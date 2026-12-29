// Таблиця вправ на сторінці адміністрування
import { buildDetailsUrl, categoryLabel, formatNumber } from './format.js';
import { setSafeHref } from './safe-url.js';
import type { Exercise } from './types/exercise.js';

function createCell(content: string | Node, className = ''): HTMLTableCellElement {
  const cell = document.createElement('td');
  if (className !== '') {
    cell.className = className;
  }
  cell.append(content);
  return cell;
}

// Назва вправи в прихованому тексті: без неї програма екранного доступу читала б
// однакові посилання «Редагувати»
function createLink(text: string, href: string, title: string): DocumentFragment {
  const link = document.createElement('a');
  const hint = document.createElement('span');
  hint.className = 'visually-hidden';
  hint.textContent = ` «${title}»`;
  link.append(text, hint);
  const fragment = document.createDocumentFragment();
  fragment.append(link);
  setSafeHref(link, href);
  return fragment;
}

function createRow(item: Exercise): HTMLTableRowElement {
  const header = document.createElement('th');
  header.scope = 'row';
  header.textContent = item.title;

  const reps = document.createElement('data');
  reps.value = String(item.reps);
  reps.textContent = formatNumber(item.reps);

  const actions = document.createElement('div');
  actions.className = 'row-actions';
  actions.append(
    createLink('Редагувати', `admin-edit.html?${new URLSearchParams({ id: item.id })}`, item.title),
    createLink('Переглянути', buildDetailsUrl(item.id), item.title),
  );

  const row = document.createElement('tr');
  row.append(
    header,
    createCell(categoryLabel(item.category)),
    createCell(reps, 'data-table__num'),
    createCell(item.isBase ? 'Базова' : 'Допоміжна'),
    createCell(actions),
  );
  return row;
}

export function renderAdminTable(body: HTMLTableSectionElement, items: readonly Exercise[]): void {
  body.replaceChildren(...items.map(createRow));
}
