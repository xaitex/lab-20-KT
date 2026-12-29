import { beforeEach, describe, expect, it } from 'vitest';
import { renderCatalog } from '../src/catalog.js';
import { requireElement } from '../src/dom.js';
import { renderCardMarks, renderItemMarks } from '../src/user-marks.js';
import { findExercise } from './helpers.js';
import { openCatalog, openDetails } from './pages.js';

const NOTHING = { favorites: new Set<string>(), records: new Map<string, number>() };

describe('renderCardMarks', () => {
  let list: HTMLUListElement;

  beforeEach(() => {
    openCatalog();
    list = requireElement('#catalog-list', HTMLUListElement);
    const template = requireElement('#card-template', HTMLTemplateElement);
    renderCatalog(list, [findExercise('e1'), findExercise('e2')], template);
  });

  it('позначає вибрані картки й показує рекорди', () => {
    renderCardMarks(list, { favorites: new Set(['e2']), records: new Map([['e1', 12]]) });
    expect(list.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    expect(list.querySelector('#exercise-e2 [aria-pressed="true"]')).not.toBeNull();
    const record = requireElement('#exercise-e1 .card__record', HTMLElement, list);
    expect(record.textContent).toBe('Особистий рекорд: 12 повторень');
    expect(record.hidden).toBe(false);
  });

  it('прибирає позначки, яких уже немає', () => {
    renderCardMarks(list, { favorites: new Set(['e2']), records: new Map([['e1', 12]]) });
    renderCardMarks(list, NOTHING);
    expect(list.querySelectorAll('[aria-pressed="true"]')).toHaveLength(0);
    expect(list.querySelectorAll('.card__record:not([hidden])')).toHaveLength(0);
  });

  it('довільні рядки зі сховища не ламають рендер', () => {
    const favorites = new Set(['"]', 'a b[', '']);
    expect(() => {
      renderCardMarks(list, { ...NOTHING, favorites });
    }).not.toThrow();
  });
});

describe('renderItemMarks', () => {
  it('показує стан вправи на сторінці деталей', () => {
    openDetails();
    const view = {
      favoriteButton: requireElement('#favorite-button', HTMLButtonElement),
      input: requireElement('#record-input', HTMLInputElement),
      removeButton: requireElement('#record-remove', HTMLButtonElement),
    };
    renderItemMarks(view, 'e1', { favorites: new Set(['e1']), records: new Map([['e1', 12]]) });
    expect(view.favoriteButton.getAttribute('aria-pressed')).toBe('true');
    expect(view.input.value).toBe('12');
    expect(view.removeButton.hidden).toBe(false);
    renderItemMarks(view, 'e1', NOTHING);
    expect(view.input.value).toBe('');
    expect(view.removeButton.hidden).toBe(true);
  });
});
