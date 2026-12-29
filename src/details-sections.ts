// Додаткові розділи сторінки деталей (варіант 8): коментарі атлетів і вправи
// на ту саму групу м'язів іншого рівня складності
import { createCard } from './card.js';
import { formatDate, formatNumber } from './format.js';
import type { ExerciseComment } from './types/comment.js';
import type { Exercise } from './types/exercise.js';

export interface SectionView {
  section: HTMLElement;
  status: HTMLElement;
  list: HTMLUListElement;
}

export function createCommentItem(comment: ExerciseComment): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'comments__item';
  const article = document.createElement('article');
  article.className = 'comment';
  const title = document.createElement('h3');
  title.className = 'comment__author';
  title.textContent = `${comment.author}, оцінка ${formatNumber(comment.rating)} з 5`;
  const text = document.createElement('p');
  text.className = 'comment__text';
  text.textContent = comment.text;
  const date = document.createElement('time');
  date.className = 'comment__date';
  date.dateTime = comment.createdAt;
  date.textContent = formatDate(comment.createdAt);
  article.append(title, text, date);
  item.append(article);
  return item;
}

// null - коментарі не завантажилися, і це не те саме, що «коментарів немає»
export function describeComments(comments: readonly ExerciseComment[] | null): string {
  if (comments === null) {
    return 'Коментарі тимчасово недоступні';
  }
  return comments.length === 0 ? 'Коментарів поки немає' : '';
}

export function renderComments(
  view: SectionView,
  comments: readonly ExerciseComment[] | null,
): void {
  view.status.textContent = describeComments(comments);
  view.status.hidden = view.status.textContent === '';
  view.list.replaceChildren(...(comments ?? []).map(createCommentItem));
  view.section.hidden = false;
}

export function renderRelated(
  view: SectionView,
  items: readonly Exercise[],
  template: HTMLTemplateElement,
): void {
  view.status.textContent =
    items.length === 0 ? "Інших вправ на цю групу м'язів з іншим рівнем складності поки немає" : '';
  view.status.hidden = items.length > 0;
  view.list.replaceChildren(...items.map((item, index) => createCard(item, template, index)));
  view.section.hidden = false;
}
