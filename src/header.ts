// Спільна шапка всіх сторінок (partials/site-header.html): лічильник вибраного, перемикач теми
// й повідомлення, якщо браузер не дав зберегти вибір
import { requireElement } from './dom.js';
import { formatFavorites } from './format.js';
import { getStorage } from './storage.js';
import { initThemeSwitch } from './theme.js';
import { createUserState } from './user-state.js';
import type { UserState } from './user-state.js';

export const NOT_SAVED_MESSAGE =
  'Браузер не дозволив зберегти вибір: він діятиме до закриття цієї сторінки.';

export function initHeader(): UserState {
  const storage = getStorage('localStorage');
  const counter = requireElement('#favorites-counter', HTMLParagraphElement);
  const status = requireElement('#storage-status', HTMLParagraphElement);
  const reportSave = (saved: boolean): void => {
    status.textContent = saved ? '' : NOT_SAVED_MESSAGE;
  };
  initThemeSwitch(requireElement('#theme-switch', HTMLFieldSetElement), storage, reportSave);
  const user = createUserState(storage, reportSave);
  user.subscribe(() => {
    counter.textContent = formatFavorites(user.favorites.size);
  });
  return user;
}
