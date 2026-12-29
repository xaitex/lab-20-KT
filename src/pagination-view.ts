// Перемикач сторінок каталогу: посилання з реальними адресами, які можна скопіювати
// або відкрити в новій вкладці
import { parsePageNumber } from './catalog-query.js';

// Прихований текст робить назву зрозумілою і в списку посилань програми екранного доступу,
// де сусідніх елементів не видно: «Сторінка 2» замість «2»
function createHint(text: string): HTMLSpanElement {
  const hint = document.createElement('span');
  hint.className = 'visually-hidden';
  hint.textContent = text;
  return hint;
}

function createLink(content: readonly (string | Node)[], href: string): HTMLAnchorElement {
  const link = document.createElement('a');
  link.className = 'pagination__link';
  link.href = href;
  link.append(...content);
  return link;
}

// Поточна сторінка - не посилання, а текст з aria-current: за цим атрибутом її й оформлено в CSS
function createCurrent(page: number): HTMLSpanElement {
  const current = document.createElement('span');
  current.className = 'pagination__link';
  current.setAttribute('aria-current', 'page');
  current.append(createHint('Сторінка '), String(page));
  return current;
}

// buildHref - адреса сторінки каталогу з номером page і поточними умовами відбору.
// Одна сторінка перемикача не потребує
export function renderPagination(
  nav: HTMLElement,
  { page, pages }: { page: number; pages: number },
  buildHref: (page: number) => string,
): void {
  nav.hidden = pages <= 1;
  const links: HTMLElement[] = [];
  if (page > 1) {
    links.push(createLink(['Попередня', createHint(' сторінка')], buildHref(page - 1)));
  }
  for (let number = 1; number <= pages; number += 1) {
    links.push(
      number === page
        ? createCurrent(number)
        : createLink([createHint('Сторінка '), String(number)], buildHref(number)),
    );
  }
  if (page < pages) {
    links.push(createLink(['Наступна', createHint(' сторінка')], buildHref(page + 1)));
  }
  const list = document.createElement('ul');
  list.className = 'pagination__list';
  list.append(
    ...links.map((link) => {
      const item = document.createElement('li');
      item.append(link);
      return item;
    }),
  );
  nav.replaceChildren(list);
}

// Номер сторінки з посилання, яке натиснули, або null, якщо клацання треба лишити браузеру:
// воно не на посиланні або з клавішею-модифікатором (нова вкладка, нове вікно, завантаження)
export function readLinkTarget(event: MouseEvent): number | null {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  return link === null ? null : parsePageNumber(new URL(link.href).searchParams.get('page'));
}
