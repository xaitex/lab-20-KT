// Форма фільтрів каталогу: читання стану з полів і заповнення полів станом
import { requireElement } from './dom.js';
import { readText } from './form-values.js';
import { isCategoryFilter, isDifficultyFilter, isSortKey } from './guards.js';
import { DEFAULT_QUERY } from './types/catalog-query.js';
import type { CatalogQuery } from './types/catalog-query.js';

// Значення полів - рядки, які можна змінити в DevTools, тож вони перевіряються, як і адреса.
// Номера сторінки у формі немає: нові умови відбору завжди відкривають першу сторінку.
// Функція отримує FormData, а не форму, тому працює і в Node.js.
// Невідмічений прапорець у FormData не потрапляє
export function readQueryFromForm(data: FormData): CatalogQuery {
  const category = readText(data, 'category');
  const difficulty = readText(data, 'difficulty');
  const sort = readText(data, 'sort');
  return {
    query: readText(data, 'q'),
    category: isCategoryFilter(category) ? category : DEFAULT_QUERY.category,
    difficulty: isDifficultyFilter(difficulty) ? difficulty : DEFAULT_QUERY.difficulty,
    sort: isSortKey(sort) ? sort : DEFAULT_QUERY.sort,
    baseOnly: readText(data, 'baseOnly') === 'true',
    page: DEFAULT_QUERY.page,
  };
}

// Група перемикачів - RadioNodeList, її value обирає перемикач із таким значенням
function selectRadio(form: HTMLFormElement, name: string, value: string): void {
  const group = form.elements.namedItem(name);
  if (group instanceof RadioNodeList) {
    group.value = value;
  }
}

// Поля зі стану: під час відкриття сторінки за посиланням і після «Назад» чи «Вперед»
export function fillFilterForm(form: HTMLFormElement, query: CatalogQuery): void {
  requireElement('[name="q"]', HTMLInputElement, form).value = query.query;
  selectRadio(form, 'category', query.category);
  selectRadio(form, 'difficulty', query.difficulty);
  requireElement('[name="sort"]', HTMLSelectElement, form).value = query.sort;
  requireElement('[name="baseOnly"]', HTMLInputElement, form).checked = query.baseOnly;
}
