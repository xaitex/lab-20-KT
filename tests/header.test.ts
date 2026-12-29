import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initHeader, NOT_SAVED_MESSAGE } from '../src/header.js';
import { FAVORITES_KEY } from '../src/storage.js';
import { openHeader } from './pages.js';

const textOf = (selector: string): string | undefined =>
  document.querySelector(selector)?.textContent;

beforeEach(() => {
  localStorage.clear();
  openHeader();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('initHeader', () => {
  it('лічильник одразу показує збережену кількість', () => {
    localStorage.setItem(FAVORITES_KEY, '["e1","e4"]');
    initHeader();
    expect(textOf('#favorites-counter')).toBe('У вибраному 2 вправи');
  });

  it('лічильник змінюється разом із вибраним', () => {
    const user = initHeader();
    user.toggleFavorite('e1');
    expect(textOf('#favorites-counter')).toBe('У вибраному 1 вправа');
    expect(textOf('#storage-status')).toBe('');
  });

  it('повідомляє, що вибір не збережено, і прибирає повідомлення після вдалого запису', () => {
    const user = initHeader();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Сховище переповнене', 'QuotaExceededError');
    });
    user.toggleFavorite('e1');
    expect(textOf('#storage-status')).toBe(NOT_SAVED_MESSAGE);
    expect(textOf('#favorites-counter')).toBe('У вибраному 1 вправа');
    setItem.mockRestore();
    user.toggleFavorite('e4');
    expect(textOf('#storage-status')).toBe('');
  });
});
