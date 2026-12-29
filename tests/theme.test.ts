import { beforeEach, describe, expect, it, vi } from 'vitest';
import themeScript from '../partials/theme-script.html?raw';
import { requireElement } from '../src/dom.js';
import { THEME_KEY, THEMES } from '../src/storage.js';
import { applyTheme, initThemeSwitch } from '../src/theme.js';
import { openHeader } from './pages.js';

const root = document.documentElement;
const getGroup = (): HTMLFieldSetElement => requireElement('#theme-switch', HTMLFieldSetElement);
const getOption = (value: string): HTMLInputElement =>
  requireElement(`[name="theme"][value="${value}"]`, HTMLInputElement);

beforeEach(() => {
  localStorage.clear();
  delete root.dataset.theme;
  openHeader();
});

describe('applyTheme', () => {
  it('записує вибрану тему в data-theme, а для системної прибирає атрибут', () => {
    applyTheme(root, 'dark');
    expect(root.dataset.theme).toBe('dark');
    applyTheme(root, 'system');
    expect(root.hasAttribute('data-theme')).toBe(false);
  });
});

describe('initThemeSwitch', () => {
  it('у розмітці є перемикач для кожної теми', () => {
    const values = Array.from(getGroup().querySelectorAll('input'), (input) => input.value);
    expect(values).toEqual([...THEMES]);
  });

  it.each([
    ['dark', 'dark', 'dark'],
    ['purple', 'system', undefined],
  ])('збережене значення %s позначає варіант %s', (saved, checked, theme) => {
    localStorage.setItem(THEME_KEY, saved);
    initThemeSwitch(getGroup(), localStorage, vi.fn());
    expect(getOption(checked).checked).toBe(true);
    expect(root.dataset.theme).toBe(theme);
  });

  it('вибір застосовується одразу й зберігається', () => {
    const onSave = vi.fn();
    initThemeSwitch(getGroup(), localStorage, onSave);
    getOption('light').click();
    expect(root.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(onSave).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('підхоплює тему, вибрану в іншій вкладці', () => {
    initThemeSwitch(getGroup(), localStorage, vi.fn());
    localStorage.setItem(THEME_KEY, 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY }));
    expect(root.dataset.theme).toBe('dark');
    expect(getOption('dark').checked).toBe(true);
  });
});

it('скрипт у head читає той самий ключ і знає всі теми, крім системної', () => {
  expect(themeScript).toContain(`'${THEME_KEY}'`);
  for (const theme of THEMES.filter((name) => name !== 'system')) {
    expect(themeScript).toContain(`'${theme}'`);
  }
});
