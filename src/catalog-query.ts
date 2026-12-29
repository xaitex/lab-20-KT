// Стан каталогу (types/catalog-query.ts) в адресному рядку й у параметрах запиту json-server.
// Лише чисті функції: їх перевіряє модуль перевірок без сервера й браузера
import { normalize } from './collection.js';
import { isCategoryFilter, isDifficultyFilter, isSortKey } from './guards.js';
import { DEFAULT_QUERY } from './types/catalog-query.js';
import type { CatalogQuery, SortKey } from './types/catalog-query.js';

// ---------- Адресний рядок ----------

// Збігається з maxlength поля пошуку
const MAX_QUERY_LENGTH = 100;

// Номер сторінки з адреси: лише ціле число від 1, інше - перша сторінка.
// Чи існує сторінка з таким номером, знає сервер
export function parsePageNumber(raw: string | null): number {
  return raw !== null && /^[1-9]\d{0,5}$/.test(raw) ? Number(raw) : DEFAULT_QUERY.page;
}

// Адресу може змінити будь-хто, тому кожен параметр перевіряється, а некоректний
// замінюється значенням за замовчуванням
export function readCatalogQuery(params: URLSearchParams): CatalogQuery {
  const query = params.get('q') ?? DEFAULT_QUERY.query;
  const category = params.get('category');
  const difficulty = params.get('difficulty');
  const sort = params.get('sort');
  return {
    query: query.length <= MAX_QUERY_LENGTH ? query : DEFAULT_QUERY.query,
    category: isCategoryFilter(category) ? category : DEFAULT_QUERY.category,
    difficulty: isDifficultyFilter(difficulty) ? difficulty : DEFAULT_QUERY.difficulty,
    sort: isSortKey(sort) ? sort : DEFAULT_QUERY.sort,
    baseOnly: params.get('baseOnly') === 'true',
    page: parsePageNumber(params.get('page')),
  };
}

// Рядок параметрів для адреси. Значення за замовчуванням не записуються: початковий стан -
// порожній рядок. Сторонні параметри з current (?source=mock, ?delay=500) зберігаються
export function writeCatalogQuery(
  query: CatalogQuery,
  current: URLSearchParams = new URLSearchParams(),
): string {
  const params = new URLSearchParams(current);
  const write = (name: string, value: string, initial: string): void => {
    if (value === initial) {
      params.delete(name);
    } else {
      params.set(name, value);
    }
  };
  write('q', query.query, DEFAULT_QUERY.query);
  write('category', query.category, DEFAULT_QUERY.category);
  write('difficulty', query.difficulty, DEFAULT_QUERY.difficulty);
  write('sort', query.sort, DEFAULT_QUERY.sort);
  write('baseOnly', String(query.baseOnly), String(DEFAULT_QUERY.baseOnly));
  write('page', String(query.page), String(DEFAULT_QUERY.page));
  return params.toString();
}

// ---------- Параметри запиту json-server ----------

// Мінус - за спаданням. За difficulty сортувати не можна: абетковий порядок рядків -
// advanced, beginner, intermediate. Тому сервер зберігає ще й числовий ранг рівня
// (difficultyRank, його додає http-service.ts), а за однакового рангу впорядковує за назвою
const SORT_PARAMS = {
  'title-asc': 'title',
  'reps-asc': 'reps',
  'reps-desc': '-reps',
  'difficulty-asc': 'difficultyRank,title',
  'date-desc': '-addedAt',
} satisfies Record<SortKey, string>;

// Умова відбору. Усе - в одному об'єкті _where: якщо він є, json-server ігнорує звичайні
// параметри (category=chest). Ключі одного об'єкта поєднуються як «і», масив or - як «або».
// null - умов немає
export function buildWhere(query: CatalogQuery): Record<string, unknown> | null {
  const where: Record<string, unknown> = {};
  if (query.category !== 'all') {
    where.category = { eq: query.category };
  }
  if (query.difficulty !== 'all') {
    where.difficulty = { eq: query.difficulty };
  }
  if (query.baseOnly) {
    where.isBase = { eq: true };
  }
  const needle = normalize(query.query);
  if (needle !== '') {
    where.or = [{ title: { contains: needle } }, { description: { contains: needle } }];
  }
  return Object.keys(where).length === 0 ? null : where;
}

export function buildCatalogParams(query: CatalogQuery, perPage: number): Record<string, string> {
  const params: Record<string, string> = {
    _sort: SORT_PARAMS[query.sort],
    _page: String(query.page),
    _per_page: String(perPage),
  };
  const where = buildWhere(query);
  if (where !== null) {
    params._where = JSON.stringify(where);
  }
  return params;
}
