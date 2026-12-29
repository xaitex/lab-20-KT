import { describe, expect, it } from 'vitest';
import { readLinkTarget, renderPagination } from '../src/pagination-view.js';

function render(page: number, pages: number): HTMLElement {
  const nav = document.createElement('nav');
  renderPagination(nav, { page, pages }, (number) => `?page=${String(number)}`);
  return nav;
}

const labels = (nav: HTMLElement): string[] =>
  Array.from(nav.querySelectorAll('li'), (item) => item.textContent);

describe('renderPagination', () => {
  it.each([
    [1, ['Сторінка 1', 'Сторінка 2', 'Сторінка 3', 'Наступна сторінка']],
    [2, ['Попередня сторінка', 'Сторінка 1', 'Сторінка 2', 'Сторінка 3', 'Наступна сторінка']],
    [3, ['Попередня сторінка', 'Сторінка 1', 'Сторінка 2', 'Сторінка 3']],
  ])('сторінка %d з 3', (page, expected) => {
    const nav = render(page, 3);
    expect(labels(nav)).toEqual(expected);
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe(
      `Сторінка ${String(page)}`,
    );
  });

  it('для однієї сторінки перемикач схований', () => {
    expect(render(1, 1).hidden).toBe(true);
  });
});

describe('readLinkTarget', () => {
  it.each([
    ['звичайне клацання', {}, 2],
    ['з Ctrl - нова вкладка', { ctrlKey: true }, null],
    ['середня кнопка', { button: 1 }, null],
  ])('%s', (_label, options, expected) => {
    const nav = render(1, 3);
    let target: number | null | undefined;
    nav.addEventListener('click', (event) => {
      event.preventDefault();
      target = readLinkTarget(event);
    });
    nav
      .querySelector('a')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...options }));
    expect(target).toBe(expected);
  });
});
