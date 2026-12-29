import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleCatalogClick, isCardAction } from '../src/actions.js';
import type { CardActionResult } from '../src/actions.js';
import { renderCatalog } from '../src/catalog.js';
import { requireElement } from '../src/dom.js';
import { findExercise } from './helpers.js';
import { openCatalog } from './pages.js';

describe('isCardAction', () => {
  it.each([
    ['favorite', true],
    ['toggle-description', true],
    ['delete', false],
    [undefined, false],
  ])('%s - %s', (value, expected) => {
    expect(isCardAction(value)).toBe(expected);
  });
});

describe('handleCatalogClick', () => {
  const onAction = vi.fn<(result: CardActionResult | null) => void>();

  beforeEach(() => {
    openCatalog();
    onAction.mockClear();
    const list = requireElement('#catalog-list', HTMLUListElement);
    const template = requireElement('#card-template', HTMLTemplateElement);
    renderCatalog(list, [findExercise('e1')], template);
    list.addEventListener('click', (event) => {
      onAction(handleCatalogClick(event, list));
    });
  });

  it('кнопка вибраного змінює aria-pressed', () => {
    const button = requireElement('[data-action="favorite"]', HTMLButtonElement);
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(onAction.mock.lastCall?.[0]).toMatchObject({ action: 'favorite' });
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('кнопка опису відкриває його, змінює підпис і aria-expanded', () => {
    const button = requireElement('[data-action="toggle-description"]', HTMLButtonElement);
    const description = requireElement('.card__desc', HTMLElement);
    button.click();
    expect(description.hidden).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.textContent).toContain('Сховати опис');
    button.click();
    expect(description.hidden).toBe(true);
  });

  it('клацання повз кнопку - не дія', () => {
    requireElement('.card__title', HTMLHeadingElement).click();
    expect(onAction).toHaveBeenCalledExactlyOnceWith(null);
  });
});
