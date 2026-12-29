// Позначки користувача (ЛР19) на картках і в розділі «Мої позначки» сторінки деталей
import { requireElement } from './dom.js';
import { formatRecord } from './format.js';
import type { UserState } from './user-state.js';

type Marks = Pick<UserState, 'favorites' | 'records'>;

// Ідентифікатори зі сховища порівнюються з data-id, а не підставляються в селектор: сховище може
// містити будь-який рядок, і селектор з ним кинув би виняток
export function renderCardMarks(list: HTMLElement, { favorites, records }: Marks): void {
  for (const card of list.querySelectorAll<HTMLElement>('.card[data-id]')) {
    const id = card.dataset.id ?? '';
    requireElement('[data-action="favorite"]', HTMLButtonElement, card).setAttribute(
      'aria-pressed',
      String(favorites.has(id)),
    );
    const reps = records.get(id);
    const record = requireElement('.card__record', HTMLParagraphElement, card);
    record.hidden = reps === undefined;
    record.textContent = reps === undefined ? '' : formatRecord(reps);
  }
}

export interface MarksView {
  favoriteButton: HTMLButtonElement;
  input: HTMLInputElement;
  removeButton: HTMLButtonElement;
}

export function renderItemMarks(view: MarksView, id: string, { favorites, records }: Marks): void {
  view.favoriteButton.setAttribute('aria-pressed', String(favorites.has(id)));
  const reps = records.get(id);
  view.input.value = reps === undefined ? '' : String(reps);
  view.removeButton.hidden = reps === undefined;
}
