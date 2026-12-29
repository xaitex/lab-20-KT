import { beforeEach, describe, expect, it } from 'vitest';
import { describeEmptyResult, renderCatalog } from '../src/catalog.js';
import { renderCatalogState } from '../src/catalog-view.js';
import type { CatalogView } from '../src/catalog-view.js';
import { exercises } from '../src/data.js';
import { requireElement } from '../src/dom.js';
import { DEFAULT_QUERY, PER_PAGE } from '../src/types/catalog-query.js';
import { findExercise } from './helpers.js';
import { openCatalog } from './pages.js';

const items = exercises.slice(0, 3);

beforeEach(openCatalog);

const getList = (): HTMLUListElement => requireElement('#catalog-list', HTMLUListElement);
const getTemplate = (): HTMLTemplateElement =>
  requireElement('#card-template', HTMLTemplateElement);

function cardIds(list: HTMLElement): string[] {
  return Array.from(list.querySelectorAll('.card'), (card) => card.id);
}

describe('renderCatalog', () => {
  it('відмальовує всі вправи й повертає їх кількість', () => {
    const list = getList();
    expect(renderCatalog(list, items, getTemplate())).toBe(3);
    expect(cardIds(list)).toEqual(['exercise-e1', 'exercise-e2', 'exercise-e3']);
  });

  it('повторний рендер замінює список і зберігає елементи вправ, що лишилися', () => {
    const list = getList();
    renderCatalog(list, items, getTemplate());
    const [first] = list.children;
    renderCatalog(list, [findExercise('e4'), findExercise('e1')], getTemplate());
    expect(cardIds(list)).toEqual(['exercise-e4', 'exercise-e1']);
    expect(list.children[1]).toBe(first);
  });

  it('виділяє в назві збіг із запитом', () => {
    const list = getList();
    renderCatalog(list, [findExercise('e2')], getTemplate(), { query: ' ЖИМ ' });
    expect(list.querySelector('.card__link mark')?.textContent).toBe('Жим');
    expect(list.querySelector('.card__link')?.textContent).toBe(findExercise('e2').title);
  });

  it('порожній список - повідомлення з кнопкою скидання форми', () => {
    const list = getList();
    const options = { emptyMessage: 'Нічого немає.', resetFormId: 'catalog-filter-form' };
    expect(renderCatalog(list, [], getTemplate(), options)).toBe(0);
    expect(list.querySelector('.catalog__empty p')?.textContent).toBe('Нічого немає.');
    expect(requireElement('button', HTMLButtonElement, list).type).toBe('reset');
  });
});

describe('describeEmptyResult', () => {
  it.each([
    [{}, 'Вправ не знайдено.'],
    [{ query: ' жим ' }, 'За запитом «жим» вправ не знайдено.'],
    [
      { category: 'arms', difficulty: 'advanced' },
      'У категорії «Руки (біцепс і трицепс)» з рівнем «Високий» вправ не знайдено.',
    ],
    [{ baseOnly: true }, 'Серед базових вправ вправ не знайдено.'],
  ] as const)('умови %o', (changes, expected) => {
    expect(describeEmptyResult({ ...DEFAULT_QUERY, ...changes })).toBe(expected);
  });
});

describe('renderCatalogState', () => {
  const context = { query: '', emptyMessage: 'За запитом «ы» вправ не знайдено.' };

  function getView(): CatalogView {
    return {
      list: getList(),
      status: requireElement('#catalog-status', HTMLParagraphElement),
      template: getTemplate(),
      emptyBox: requireElement('#catalog-empty', HTMLDivElement),
      emptyText: requireElement('#catalog-empty-text', HTMLParagraphElement),
      errorBox: requireElement('#catalog-error', HTMLDivElement),
      errorText: requireElement('#catalog-error-text', HTMLParagraphElement),
      retryButton: requireElement('#catalog-retry', HTMLButtonElement),
    };
  }

  it('завантаження показує скелетні картки, лише якщо список порожній', () => {
    const view = getView();
    view.list.replaceChildren();
    renderCatalogState(view, { status: 'loading' }, context);
    expect(view.list.querySelectorAll('.skeleton')).toHaveLength(PER_PAGE);
    expect(view.list.getAttribute('aria-busy')).toBe('true');
    renderCatalog(view.list, items, view.template);
    renderCatalogState(view, { status: 'loading' }, context);
    expect(cardIds(view.list)).toHaveLength(3);
  });

  it('успіх показує картки й кількість знайдених', () => {
    const view = getView();
    const data = { data: items, page: 1, pages: 3, total: 15 };
    renderCatalogState(view, { status: 'success', data }, context);
    expect(cardIds(view.list)).toHaveLength(3);
    expect(view.status.textContent).toBe('Знайдено 15 вправ, сторінка 1 з 3');
    expect(view.list.hasAttribute('aria-busy')).toBe(false);
  });

  it('порожній результат показує блок з умовами відбору', () => {
    const view = getView();
    renderCatalogState(view, { status: 'empty' }, context);
    expect(view.emptyBox.hidden).toBe(false);
    expect(view.emptyText.textContent).toBe(context.emptyMessage);
    expect(view.list.childElementCount).toBe(0);
  });

  it.each([true, false])('помилка: кнопка повтору видима - %s', (canRetry) => {
    const view = getView();
    renderCatalogState(view, { status: 'error', message: 'Збій', canRetry }, context);
    expect(view.errorBox.hidden).toBe(false);
    expect(view.errorText.textContent).toBe('Збій');
    expect(view.retryButton.hidden).toBe(!canRetry);
  });
});
