// Тема оформлення (ЛР19): «як у системі», «світла» або «темна». Кольори описано через light-dark(),
// тож досить атрибута data-theme на <html>: за ним css змінює color-scheme.
// Під час відкриття сторінки тему до першого кадру ставить partials/theme-script.html
import { loadTheme, parseTheme, saveTheme, THEME_KEY } from './storage.js';
import type { Theme } from './storage.js';
import { watchStorage } from './user-state.js';

export function applyTheme(root: HTMLElement, theme: Theme): void {
  if (theme === 'system') {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
}

// Позначає перемикач, що відповідає темі
export function checkThemeOption(group: HTMLElement, theme: Theme): void {
  for (const input of group.querySelectorAll('input')) {
    input.checked = input.value === theme;
  }
}

export function initThemeSwitch(
  group: HTMLElement,
  storage: Storage | null,
  onSave: (saved: boolean) => void,
): void {
  const root = group.ownerDocument.documentElement;
  const show = (): void => {
    const theme = loadTheme(storage);
    applyTheme(root, theme);
    checkThemeOption(group, theme);
  };
  show();
  watchStorage(THEME_KEY, show);
  group.addEventListener('change', (event) => {
    if (event.target instanceof HTMLInputElement) {
      const theme = parseTheme(event.target.value);
      applyTheme(root, theme);
      onSave(saveTheme(storage, theme));
    }
  });
}
