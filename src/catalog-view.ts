// Відображення станів каталогу: скелетні картки, картки, порожній стан, помилка.
// Блоки порожнього стану й помилки існують у розмітці від початку й перемикаються атрибутом hidden
import { renderCatalog } from './catalog.js';
import { formatFound, formatFoundPage } from './format.js';
import type { LoadState } from './load-state.js';
import type { Page } from './types/catalog-query.js';
import { PER_PAGE } from './types/catalog-query.js';
import type { Exercise } from './types/exercise.js';

export interface CatalogView {
  list: HTMLUListElement;
  status: HTMLElement; // role="status": оголошує завантаження й кількість
  template: HTMLTemplateElement;
  emptyBox: HTMLElement;
  emptyText: HTMLElement;
  errorBox: HTMLElement; // role="alert"
  errorText: HTMLElement;
  retryButton: HTMLButtonElement;
}

// Скелетна картка займає в сітці те саме місце, що й справжня (ті самі шість рядків),
// тому після завантаження сторінка не «стрибає». aria-hidden: про завантаження повідомляє статус
export function createSkeletonCard(): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'catalog__item skeleton';
  item.setAttribute('aria-hidden', 'true');
  const card = document.createElement('div');
  card.className = 'card skeleton__card';
  for (const part of ['image', 'title', 'badges', 'more', 'date', 'footer']) {
    const block = document.createElement('span');
    block.className = `skeleton__block skeleton__block--${part}`;
    card.append(block);
  }
  item.append(card);
  return item;
}

export interface CatalogContext {
  query: string; // для виділення збігу в назвах
  emptyMessage: string; // текст порожнього стану з умовами відбору
}

// Вичерпний switch: новий стан без гілки - помилка компіляції в default
export function renderCatalogState(
  view: CatalogView,
  state: LoadState<Page<Exercise>>,
  context: CatalogContext,
): void {
  view.emptyBox.hidden = true;
  view.errorBox.hidden = true;
  switch (state.status) {
    case 'loading':
      view.list.setAttribute('aria-busy', 'true');
      // Скелетні картки - лише коли показувати ще нічого. Під час зміни умов попередні картки
      // лишаються приглушеними: перехід почнеться з них, і буде видно, куди перемістилася кожна
      if (view.list.childElementCount === 0) {
        view.list.replaceChildren(...Array.from({ length: PER_PAGE }, createSkeletonCard));
      }
      view.status.textContent = 'Завантаження...';
      break;
    case 'success':
      view.list.removeAttribute('aria-busy');
      renderCatalog(view.list, state.data.data, view.template, {
        query: context.query,
        emptyMessage: 'На цій сторінці немає вправ з коректними даними.',
      });
      view.status.textContent = formatFoundPage(state.data);
      break;
    case 'empty':
      view.list.removeAttribute('aria-busy');
      view.list.replaceChildren();
      view.emptyText.textContent = context.emptyMessage; // текст запиту - лише через textContent
      view.emptyBox.hidden = false;
      view.status.textContent = formatFound(0); // подробиці - у блоці порожнього стану
      break;
    case 'error':
      view.list.removeAttribute('aria-busy');
      view.list.replaceChildren();
      view.errorText.textContent = state.message;
      view.retryButton.hidden = !state.canRetry;
      view.errorBox.hidden = false;
      view.status.textContent = ''; // повідомлення оголосить role="alert"
      break;
    default: {
      const unreachable: never = state;
      throw new Error(`Невідомий стан ${String(unreachable)}`);
    }
  }
}
