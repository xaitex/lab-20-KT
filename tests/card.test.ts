import { beforeEach, describe, expect, it } from 'vitest';
import { createCard } from '../src/card.js';
import { requireElement } from '../src/dom.js';
import { findExercise } from './helpers.js';
import { openCatalog } from './pages.js';

const item = findExercise('e1');

beforeEach(openCatalog);

const getTemplate = (): HTMLTemplateElement =>
  requireElement('#card-template', HTMLTemplateElement);

function textOf(card: HTMLElement, selector: string): string | undefined {
  return card.querySelector(selector)?.textContent.replace(/\s+/g, ' ').trim();
}

describe('createCard', () => {
  it('заповнює шаблон даними вправи', () => {
    const card = createCard(item, getTemplate(), 0);
    expect(textOf(card, '.card__link')).toBe(item.title);
    expect(textOf(card, '.card__category')).toContain('Ноги та сідниці');
    expect(textOf(card, '.card__type')).toContain('Базова змагальна вправа');
    expect(textOf(card, '.card__reps')).toContain('25 підйомів (5×5)');
    expect(textOf(card, '.card__level')).toContain('Високий');
    expect(textOf(card, '.card__date')).toContain('1 вересня 2026');
    expect(requireElement('.card__link', HTMLAnchorElement, card).href).toContain(
      'details.html?id=e1',
    );
  });

  it("дає картці й опису унікальні id і пов'язує кнопку з описом", () => {
    const card = createCard(item, getTemplate(), 0);
    expect(card.querySelector('.card')).toHaveProperty('id', 'exercise-e1');
    expect(card.querySelector('.card__desc')).toHaveProperty('id', 'description-e1');
    expect(
      card.querySelector('[data-action="toggle-description"]')?.getAttribute('aria-controls'),
    ).toBe('description-e1');
  });

  it.each([
    ['першого ряду завантажується одразу', true, 'eager'],
    ['нижче - ліниво', false, 'lazy'],
  ])('зображення картки %s', (_label, inFirstRow, loading) => {
    const card = createCard(item, getTemplate(), 0, inFirstRow);
    const image = requireElement('.card__image', HTMLImageElement, card);
    expect(image.loading).toBe(loading);
    expect(image.alt).toBe(item.imageAlt);
    expect(image.srcset).toContain('images/e1-320.webp 320w');
  });

  it('виводить дані як текст: розмітка в назві не стає елементом', () => {
    const title = '<img src=x onerror=alert(1)>';
    const card = createCard({ ...item, title }, getTemplate(), 0);
    expect(textOf(card, '.card__link')).toBe(title);
    expect(card.querySelectorAll('img')).toHaveLength(1);
  });

  it('затримка появи не росте далі восьмої картки', () => {
    const indexOf = (index: number): string =>
      createCard(item, getTemplate(), index).style.getPropertyValue('--index');
    expect([indexOf(0), indexOf(8), indexOf(20)]).toEqual(['0', '8', '8']);
  });

  it.each(['.card__link', '.card__image', '.card__level'])(
    'неповний шаблон без %s - помилка з назвою селектора',
    (selector) => {
      const template = getTemplate();
      template.content.querySelector(selector)?.remove();
      expect(() => createCard(item, template, 0)).toThrow(selector);
    },
  );

  it('елемент іншого типу в шаблоні - теж помилка', () => {
    const template = getTemplate();
    template.content.querySelector('.card__reps data')?.replaceWith(document.createElement('span'));
    expect(() => createCard(item, template, 0)).toThrow('HTMLDataElement');
  });
});
