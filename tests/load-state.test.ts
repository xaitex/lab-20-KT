import { describe, expect, it } from 'vitest';
import { HttpError, NetworkError, NotFoundError, ParseError } from '../src/errors.js';
import { describeError, toErrorState, toPageState } from '../src/load-state.js';

// Тип рядків указано явно: інакше для різних класів помилок компілятор вивів би один з них
const errorCases: [string, unknown, string, boolean][] = [
  ['вправи немає', new NotFoundError('x9'), 'не знайдено', false],
  ["немає з'єднання", new NetworkError({ cause: new TypeError('Failed') }), 'мережу', true],
  ['тайм-аут', new DOMException('', 'TimeoutError'), 'не відповідає', true],
  ['сервер перевантажено', new HttpError(503, '/'), 'тимчасово', true],
  ['запит відхилено', new HttpError(400, '/'), 'відхилив', false],
  ['некоректні дані', new ParseError(), 'некоректні', false],
  ['невідома помилка', 'щось інше', 'Спробуйте ще раз', true],
];

describe('describeError', () => {
  it.each(errorCases)('%s', (_label, error, fragment, canRetry) => {
    const info = describeError(error);
    expect(info.message).toContain(fragment);
    expect(info.message).not.toContain('Failed');
    expect(info.canRetry).toBe(canRetry);
  });
});

describe('стани завантаження', () => {
  it('порожній результат - окремий стан', () => {
    expect(toPageState({ data: [], page: 1, pages: 1, total: 0 })).toEqual({ status: 'empty' });
  });

  it('сторінка з даними - success', () => {
    const page = { data: [1], page: 1, pages: 1, total: 1 };
    expect(toPageState(page)).toEqual({ status: 'success', data: page });
  });

  it('помилка - error з повідомленням', () => {
    expect(toErrorState(new NetworkError())).toMatchObject({ status: 'error', canRetry: true });
  });
});
