// @vitest-environment node
// DOM тут не потрібен, а в jsdom AbortSignal належить Node.js, а DOMException - jsdom: instanceof не збігся б
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError, NetworkError, NotFoundError, ParseError } from '../src/errors.js';
import { createHttpService } from '../src/http-service.js';
import { toNewExercise } from '../src/item-draft.js';
import { backoffDelay, isRetryable, retry, withRetry } from '../src/retry.js';
import { draft, fakeFetch, findExercise, json } from './helpers.js';

const BASE = 'http://localhost:3000/';
// random 0: пауза - половина експоненти, тобто 250 мс, потім 500 мс
const OPTIONS = { attempts: 3, baseDelayMs: 500, random: () => 0 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const errorCases: [string, unknown, boolean][] = [
  ["немає з'єднання", new NetworkError(), true],
  ['503', new HttpError(503, '/'), true],
  ['429', new HttpError(429, '/'), true],
  ['тайм-аут', new DOMException('', 'TimeoutError'), true],
  ['400', new HttpError(400, '/'), false],
  ['404', new NotFoundError('x'), false],
  ['некоректні дані', new ParseError(), false],
  ['скасування', new DOMException('', 'AbortError'), false],
];

describe('isRetryable', () => {
  it.each(errorCases)('%s', (_label, error, expected) => {
    expect(isRetryable(error)).toBe(expected);
  });

  it('після скасування не повторюється навіть тимчасовий збій', () => {
    expect(isRetryable(new NetworkError(), AbortSignal.abort())).toBe(false);
  });
});

describe('backoffDelay', () => {
  it.each([
    [1, 0, 250],
    [1, 1, 500],
    [2, 0, 500],
    [3, 0, 1000],
    [3, 1, 2000],
  ])('спроба %d, випадкове число %d - %d мс', (attempt, random, expected) => {
    expect(backoffDelay(attempt, 500, () => random)).toBe(expected);
  });
});

describe('withRetry', () => {
  it('після 503 чекає паузу й повторює запит', async () => {
    const items = [findExercise('e1')];
    const { fetchFn, calls } = fakeFetch((attempt) =>
      attempt === 1 ? json({}, 503) : json(items),
    );
    const result = withRetry(createHttpService(BASE, fetchFn), OPTIONS).getItems();
    await vi.advanceTimersByTimeAsync(249);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    await expect(result).resolves.toEqual(items);
  });

  it('постійний збій: три спроби, потім остання помилка', async () => {
    const { fetchFn, calls } = fakeFetch(() => json({}, 500));
    const result = expect(
      withRetry(createHttpService(BASE, fetchFn), OPTIONS).getItems(),
    ).rejects.toMatchObject({ status: 500 });
    await vi.runAllTimersAsync();
    await result;
    expect(calls).toHaveLength(3);
  });

  it('404 не повторюється', async () => {
    const { fetchFn, calls } = fakeFetch(() => json({}, 404));
    const service = withRetry(createHttpService(BASE, fetchFn), OPTIONS);
    await expect(service.getItem('x9')).rejects.toBeInstanceOf(NotFoundError);
    expect(calls).toHaveLength(1);
  });

  it('зміни надсилаються один раз: повтор POST міг би створити дублікат', async () => {
    const { fetchFn, calls } = fakeFetch(() => json({}, 503));
    const service = withRetry(createHttpService(BASE, fetchFn), OPTIONS);
    await expect(service.createItem(toNewExercise(draft))).rejects.toBeInstanceOf(HttpError);
    await expect(service.updateItem('e1', { reps: 1 })).rejects.toBeInstanceOf(HttpError);
    await expect(service.deleteItem('e1')).rejects.toBeInstanceOf(HttpError);
    expect(calls.map((call) => call.method)).toEqual(['POST', 'PATCH', 'DELETE']);
  });

  it('усі методи читання передають запит сервісу', async () => {
    const { fetchFn, calls } = fakeFetch(() => json([]));
    const service = withRetry(createHttpService(BASE, fetchFn), OPTIONS);
    await service.getItemsByCategory('legs');
    await service.getRelatedItems(findExercise('e1'));
    await service.searchItems('жим');
    await service.getComments('e1', new AbortController().signal);
    expect(calls).toHaveLength(4);
  });
});

describe('retry', () => {
  it('скасування під час паузи зупиняє повтори', async () => {
    const controller = new AbortController();
    const operation = vi.fn(() => Promise.reject(new NetworkError()));
    const result = expect(
      retry(operation, { ...OPTIONS, signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(100);
    controller.abort();
    await result;
    expect(operation).toHaveBeenCalledOnce();
  });
});
