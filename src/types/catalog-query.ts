// Стан каталогу: усе, що визначає видимий результат. Той самий об'єкт описує форму фільтрів,
// параметри адреси (index.html?q=жим&category=chest&page=2) і запит до сервера
import type { Level, MuscleGroup } from './exercise.js';

// Значення option у списку «Сортувати»
export const SORT_KEYS = [
  'title-asc',
  'reps-asc',
  'reps-desc',
  'difficulty-asc',
  'date-desc',
] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface CatalogQuery {
  query: string;
  category: MuscleGroup | 'all';
  difficulty: Level | 'all'; // варіант 8: фільтр за групою м'язів і рівнем одночасно
  sort: SortKey;
  baseOnly: boolean;
  page: number; // від 1
}

// Збігається з початковими значеннями полів у розмітці index.html
export const DEFAULT_QUERY: Readonly<CatalogQuery> = Object.freeze({
  query: '',
  category: 'all',
  difficulty: 'all',
  sort: 'title-asc',
  baseOnly: false,
  page: 1,
});

// Карток на сторінці каталогу
export const PER_PAGE = 6;

// Сторінка результату. page і pages - фактичні, з відповіді: номер за межами сервер
// замінює на останню сторінку. total - кількість записів за умовою відбору на всіх сторінках
export interface Page<T> {
  data: readonly T[];
  page: number;
  pages: number;
  total: number;
}
