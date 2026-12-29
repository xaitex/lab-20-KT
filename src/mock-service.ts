// Імітація сервера, що реалізує ExerciseService. Поводиться як сервер у трьох аспектах,
// що впливають на клієнтський код: відповідь надходить із затримкою, приходить текстом JSON
// і іноді завершується збоєм. Джерело випадкових чисел передається в налаштуваннях:
// у звичайному режимі Math.random, у перевірках - функція зі сталим значенням
import { applyFilters, filterByQuery, findById, parseId } from './collection.js';
import { delay } from './delay.js';
import { NotFoundError, ServiceError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { paginate } from './paginate.js';
import { isComment, isExercise, parseList, parseOne } from './parse.js';
import { PER_PAGE } from './types/catalog-query.js';
import type { ExerciseComment } from './types/comment.js';
import type { Exercise } from './types/exercise.js';

export interface MockOptions {
  minDelayMs: number;
  maxDelayMs: number;
  failureRate: number; // 0 - ніколи, 1 - завжди
  random: () => number; // Math.random або передбачуване джерело
  createId: () => string; // ідентифікатор нової вправи; у перевірках - стале значення
}

// Звичайний режим: затримка 300-1200 мс, збоїв немає
export const DEFAULT_MOCK_OPTIONS: Readonly<MockOptions> = Object.freeze({
  minDelayMs: 300,
  maxDelayMs: 1200,
  failureRate: 0,
  random: Math.random,
  createId: () => crypto.randomUUID(),
});

function pickDelay(options: MockOptions): number {
  return Math.round(
    options.minDelayMs + options.random() * (options.maxDelayMs - options.minDelayMs),
  );
}

// «Відповідь сервера»: затримка, можливий збій, тіло - рядок JSON
async function respond(body: unknown, options: MockOptions, signal?: AbortSignal): Promise<string> {
  await delay(pickDelay(options), signal);
  if (options.random() < options.failureRate) {
    throw new ServiceError('Сервіс тимчасово недоступний');
  }
  return JSON.stringify(body);
}

// Зміни (ЛР15) зберігаються в пам'яті сторінки: після переходу чи перезавантаження
// модуль виконується заново, і дані знову початкові. Вхідні масиви не змінюються
export function createMockService(
  initialItems: readonly Exercise[],
  initialComments: readonly ExerciseComment[],
  options: MockOptions = DEFAULT_MOCK_OPTIONS,
): ExerciseService {
  let items = [...initialItems];
  let comments = [...initialComments];

  return {
    async getItems(signal) {
      return parseList(await respond(items, options, signal), isExercise);
    },

    // Сервер спершу відповідає (затримка, можливий збій), а вже потім з'ясовується,
    // що вправи немає: як відповідь 404
    async getItem(id, signal) {
      const validId = parseId(id);
      const item = validId === null ? undefined : findById(items, validId);
      const json = await respond(item ?? null, options, signal);
      if (item === undefined) {
        throw new NotFoundError(id);
      }
      return parseOne(json, isExercise);
    },

    async getItemsByCategory(category, signal) {
      return parseList(
        await respond(
          items.filter((item) => item.category === category),
          options,
          signal,
        ),
        isExercise,
      );
    },

    async getRelatedItems(item, signal) {
      const related = items.filter(
        (other) =>
          other.category === item.category &&
          other.difficulty !== item.difficulty &&
          other.id !== item.id,
      );
      return parseList(await respond(related, options, signal), isExercise);
    },

    // Пошук за назвою й описом техніки - та сама чиста функція, що й у ЛР9
    async searchItems(query, signal) {
      return parseList(await respond(filterByQuery(items, query), options, signal), isExercise);
    },

    async getComments(itemId, signal) {
      const validId = parseId(itemId);
      const found = comments.filter((comment) => comment.exerciseId === validId);
      return parseList(await respond(found, options, signal), isComment);
    },

    // Ті самі чисті функції відбору й сортування, що й у ЛР9, але на боці «сервера»
    async getPage(query, signal) {
      const page = paginate(applyFilters(items, query), query.page, PER_PAGE);
      return { ...page, data: parseList(await respond(page.data, options, signal), isExercise) };
    },

    // Масив змінюється після успішної відповіді: збій чи скасування нічого не зберігають
    async createItem(newItem, signal) {
      const item: Exercise = { ...newItem, id: options.createId() };
      const json = await respond(item, options, signal);
      items = [...items, item];
      return parseOne(json, isExercise);
    },

    async updateItem(id, patch, signal) {
      await respond(null, options, signal);
      const item = findById(items, id); // після затримки: запис міг змінити інший запит
      if (item === undefined) {
        throw new NotFoundError(id);
      }
      const updated: Exercise = { ...item, ...patch };
      items = items.map((other) => (other.id === id ? updated : other));
      return parseOne(JSON.stringify(updated), isExercise);
    },

    async deleteItem(id, signal) {
      await respond(null, options, signal);
      if (findById(items, id) === undefined) {
        throw new NotFoundError(id);
      }
      items = items.filter((item) => item.id !== id);
      comments = comments.filter((comment) => comment.exerciseId !== id);
    },
  };
}

// ---------- Режим налагодження ----------

// Число з параметра адреси або null для відсутнього чи некоректного значення
function readNumberParam(params: URLSearchParams, name: string): number | null {
  const raw = params.get(name);
  if (raw === null || raw.trim() === '') {
    return null;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

// Налаштування імітації з адресного рядка: ?delay=500 - фіксована затримка в мс,
// ?failureRate=0.5 - імовірність збою від 0 до 1; для експериментів також
// ?minDelay=100&maxDelay=3000 - діапазон затримки. Некоректні значення ігноруються
export function readMockOptions(search: string): MockOptions {
  const params = new URLSearchParams(search);
  const options: MockOptions = { ...DEFAULT_MOCK_OPTIONS };
  const fixed = readNumberParam(params, 'delay');
  if (fixed !== null && fixed >= 0) {
    options.minDelayMs = fixed;
    options.maxDelayMs = fixed;
  } else {
    const min = readNumberParam(params, 'minDelay');
    const max = readNumberParam(params, 'maxDelay');
    if (min !== null && max !== null && min >= 0 && max >= min) {
      options.minDelayMs = min;
      options.maxDelayMs = max;
    }
  }
  const failureRate = readNumberParam(params, 'failureRate');
  if (failureRate !== null && failureRate >= 0 && failureRate <= 1) {
    options.failureRate = failureRate;
  }
  return options;
}
