// Розбір відповідей сервісу на межі програми. Відповідь - текст JSON, результат JSON.parse
// має тип unknown і стає моделлю лише після функцій-перевірок типу (як дані з форм у ЛР12).
import { ParseError } from './errors.js';
import { isLevel, isMuscleGroup } from './guards.js';
import type { Page } from './types/catalog-query.js';
import type { ExerciseComment } from './types/comment.js';
import type { Exercise, ProgramLevel } from './types/exercise.js';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Масив, кожен елемент якого проходить перевірку
function isArrayOf<T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] {
  if (!Array.isArray(value)) {
    return false;
  }
  const items: readonly unknown[] = value;
  return items.every(isItem);
}

const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isInteger = (value: unknown): value is number => Number.isInteger(value);
const isIsoDate = (value: unknown): value is string =>
  isString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);

export function isProgramLevel(value: unknown): value is ProgramLevel {
  return (
    isRecord(value) &&
    isString(value.level) &&
    isInteger(value.sets) &&
    isInteger(value.repsFrom) &&
    isInteger(value.repsTo) &&
    isNumber(value.intensityFrom) &&
    isNumber(value.intensityTo) &&
    isNumber(value.restMinutes)
  );
}

// Перевіряє всі поля моделі вправи, зокрема вкладені масиви biomechanics і programLevels
export function isExercise(value: unknown): value is Exercise {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.title) &&
    isString(value.code) &&
    isString(value.category) &&
    isMuscleGroup(value.category) &&
    isString(value.difficulty) &&
    isLevel(value.difficulty) &&
    isInteger(value.reps) &&
    isInteger(value.sets) &&
    isIsoDate(value.addedAt) &&
    isString(value.image) &&
    isString(value.imageAlt) &&
    isString(value.imageCaption) &&
    (value.description === null || isString(value.description)) &&
    isArrayOf(value.biomechanics, isString) &&
    isString(value.muscles) &&
    isString(value.equipment) &&
    typeof value.isBase === 'boolean' &&
    typeof value.available === 'boolean' &&
    isArrayOf(value.programLevels, isProgramLevel)
  );
}

export function isComment(value: unknown): value is ExerciseComment {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.exerciseId) &&
    isString(value.author) &&
    isInteger(value.rating) &&
    value.rating >= 1 &&
    value.rating <= 5 &&
    isString(value.text) &&
    isIsoDate(value.createdAt)
  );
}

// Синтаксично некоректний JSON - збій сервісу; вихідна помилка зберігається в cause
function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch (error) {
    throw new ParseError({ cause: error });
  }
}

// Список: некоректні елементи відкидаються, не-масив дає порожній список
export function parseList<T>(json: string, isItem: (value: unknown) => value is T): T[] {
  const data = parseJson(json);
  if (!Array.isArray(data)) {
    return [];
  }
  const values: readonly unknown[] = data;
  return values.filter(isItem);
}

// Один об'єкт: якщо він не проходить перевірку, повертати нічого - відповідь некоректна
export function parseOne<T>(json: string, isItem: (value: unknown) => value is T): T {
  const data = parseJson(json);
  if (!isItem(data)) {
    throw new ParseError();
  }
  return data;
}

// ---------- Сторінка каталогу (ЛР15) ----------

// Відповідь json-server на запит з _page: не масив, а об'єкт з метаданими.
// Тут лише поля, які використовує клієнт; елементи data перевіряються окремо
interface PageResponse {
  first: number;
  prev: number | null;
  pages: number;
  items: number;
  data: readonly unknown[];
}

export function isPageResponse(value: unknown): value is PageResponse {
  return (
    isRecord(value) &&
    isInteger(value.first) &&
    (value.prev === null || isInteger(value.prev)) &&
    isInteger(value.pages) &&
    isInteger(value.items) &&
    Array.isArray(value.data)
  );
}

// Номера поточної сторінки у відповіді немає: він на одиницю більший за prev, а на першій
// сторінці prev - null. Некоректні елементи відкидаються, але total їх враховує:
// це лічильник сервера. null - відповідь не є сторінкою
export function parsePageResponse<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): Page<T> | null {
  if (!isPageResponse(value)) {
    return null;
  }
  return {
    data: value.data.filter(isItem),
    page: value.prev === null ? value.first : value.prev + 1,
    pages: value.pages,
    total: value.items,
  };
}

export function parsePage<T>(json: string, isItem: (item: unknown) => item is T): Page<T> {
  const page = parsePageResponse(parseJson(json), isItem);
  if (page === null) {
    throw new ParseError();
  }
  return page;
}
