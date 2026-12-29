// @vitest-environment node
// DOM тут не потрібен, а в jsdom AbortSignal належить Node.js, а DOMException - jsdom: instanceof не збігся б
import { describe, expect, it, vi } from 'vitest';
import { comments } from '../src/comments-data.js';
import { exercises } from '../src/data.js';
import { NotFoundError, ServiceError } from '../src/errors.js';
import type { ExerciseService } from '../src/exercise-service.js';
import { toNewExercise } from '../src/item-draft.js';
import { createMockService, DEFAULT_MOCK_OPTIONS, readMockOptions } from '../src/mock-service.js';
import { DEFAULT_QUERY } from '../src/types/catalog-query.js';
import { draft, findExercise } from './helpers.js';

const createFastService = (failureRate = 0): ExerciseService =>
  createMockService(exercises, comments, {
    minDelayMs: 0,
    maxDelayMs: 0,
    failureRate,
    random: () => 0.5,
    createId: () => 'new-1',
  });

describe('читання', () => {
  it('віддає копії даних, що пройшли розбір JSON', async () => {
    const service = createFastService();
    await expect(service.getItems()).resolves.toEqual(exercises);
    const item = await service.getItem('e3');
    expect(item).toEqual(findExercise('e3'));
    expect(item).not.toBe(findExercise('e3'));
  });

  it('відбирає за групою, схожістю, запитом і вправою коментарів', async () => {
    const service = createFastService();
    const legs = await service.getItemsByCategory('legs');
    expect(legs.every((item) => item.category === 'legs')).toBe(true);
    const related = await service.getRelatedItems(findExercise('e1'));
    expect(related.map((item) => item.id)).not.toContain('e1');
    expect(related.every((item) => item.difficulty !== 'advanced')).toBe(true);
    await expect(service.searchItems('жим')).resolves.not.toHaveLength(0);
    await expect(service.getComments('e1')).resolves.toHaveLength(3);
    await expect(service.getComments('e7')).resolves.toEqual([]);
  });

  it('getPage поєднує групу й рівень', async () => {
    const page = await createFastService().getPage({
      ...DEFAULT_QUERY,
      category: 'back',
      difficulty: 'beginner',
    });
    expect(page.total).toBe(2);
    for (const item of page.data) {
      expect(item).toMatchObject({ category: 'back', difficulty: 'beginner' });
    }
  });

  it('невідома вправа - NotFoundError, збій сервера - ServiceError', async () => {
    await expect(createFastService().getItem('x9')).rejects.toBeInstanceOf(NotFoundError);
    const failure = createFastService(1).getItem('e3');
    await expect(failure).rejects.toBeInstanceOf(ServiceError);
    await expect(failure).rejects.not.toBeInstanceOf(NotFoundError);
  });
});

describe('зміни', () => {
  it('нову вправу видно в getItem і getPage', async () => {
    const service = createFastService();
    await expect(service.createItem(toNewExercise(draft))).resolves.toMatchObject({ id: 'new-1' });
    await expect(service.getItem('new-1')).resolves.toMatchObject({ title: draft.title });
    const { total } = await service.getPage(DEFAULT_QUERY);
    expect(total).toBe(exercises.length + 1);
  });

  it('updateItem змінює лише передане поле', async () => {
    const service = createFastService();
    const expected = { ...findExercise('e1'), reps: 30 };
    await expect(service.updateItem('e1', { reps: 30 })).resolves.toEqual(expected);
    await expect(service.getItem('e1')).resolves.toEqual(expected);
    await expect(service.updateItem('x9', { reps: 30 })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deleteItem видаляє вправу з коментарями, вихідні дані не змінює', async () => {
    const service = createFastService();
    await service.deleteItem('e1');
    await expect(service.getItem('e1')).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.getComments('e1')).resolves.toEqual([]);
    await expect(service.deleteItem('e1')).rejects.toBeInstanceOf(NotFoundError);
    expect(findExercise('e1').id).toBe('e1');
  });
});

describe('readMockOptions', () => {
  it.each([
    ['?delay=500&failureRate=0.25', { minDelayMs: 500, maxDelayMs: 500, failureRate: 0.25 }],
    ['?minDelay=100&maxDelay=3000', { minDelayMs: 100, maxDelayMs: 3000 }],
    ['?minDelay=300&maxDelay=100', {}],
    ['?delay=-1&failureRate=2', {}],
    ['?delay=abc&failureRate=', {}],
    ['', {}],
  ])('"%s"', (search, expected) => {
    expect(readMockOptions(search)).toEqual({ ...DEFAULT_MOCK_OPTIONS, ...expected });
  });
});

it('затримка - випадкова в межах від minDelayMs до maxDelayMs', async () => {
  vi.useFakeTimers();
  try {
    const options = { ...DEFAULT_MOCK_OPTIONS, random: () => 0.5 };
    const done = vi.fn();
    const pending = createMockService(exercises, comments, options).getItems().then(done);
    await vi.advanceTimersByTimeAsync(749);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalledOnce();
    await pending;
  } finally {
    vi.useRealTimers();
  }
});
