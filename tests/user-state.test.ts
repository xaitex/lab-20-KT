import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAVORITES_KEY, RECORDS_KEY } from '../src/storage.js';
import { createUserState, watchStorage } from '../src/user-state.js';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Інша вкладка: значення вже записане, а ця вкладка отримує лише подію
function changeFromOtherTab(key: string, value: string): void {
  localStorage.setItem(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key }));
}

describe('createUserState', () => {
  it('одразу містить збережений стан', () => {
    localStorage.setItem(FAVORITES_KEY, '["e1"]');
    localStorage.setItem(RECORDS_KEY, '{"e1":12}');
    const user = createUserState(localStorage, vi.fn());
    expect([...user.favorites]).toEqual(['e1']);
    expect(user.records.get('e1')).toBe(12);
  });

  it('зберігає зміну й повідомляє підписників', () => {
    const onSave = vi.fn();
    const listener = vi.fn();
    const user = createUserState(localStorage, onSave);
    user.subscribe(listener);
    expect(listener).toHaveBeenCalledOnce();
    user.toggleFavorite('e4');
    expect(user.setRecord('e4', 8)).toBe(true);
    expect(listener).toHaveBeenCalledTimes(3);
    expect(onSave.mock.calls).toEqual([[true], [true]]);
    expect(localStorage.getItem(FAVORITES_KEY)).toBe('["e4"]');
    expect(localStorage.getItem(RECORDS_KEY)).toBe('{"e4":8}');
  });

  it('forget прибирає видалену вправу, а для невідомої нічого не записує', () => {
    localStorage.setItem(FAVORITES_KEY, '["e1","e4"]');
    localStorage.setItem(RECORDS_KEY, '{"e1":12}');
    const onSave = vi.fn();
    const user = createUserState(localStorage, onSave);
    user.forget('e9');
    expect(onSave).not.toHaveBeenCalled();
    user.forget('e1');
    expect([...user.favorites]).toEqual(['e4']);
    expect(user.records.size).toBe(0);
  });

  it('якщо записати не вдалося, вибір діє на сторінці, а onSave отримує false', () => {
    const onSave = vi.fn();
    const user = createUserState(null, onSave);
    user.toggleFavorite('e1');
    expect(user.favorites.has('e1')).toBe(true);
    expect(user.setRecord('e1', 5)).toBe(false);
    expect(onSave.mock.calls).toEqual([[false], [false]]);
  });

  it('перечитує стан, який змінила інша вкладка', () => {
    const listener = vi.fn();
    const user = createUserState(localStorage, vi.fn());
    user.subscribe(listener);
    changeFromOtherTab(FAVORITES_KEY, '["e2","e3"]');
    changeFromOtherTab(RECORDS_KEY, '{"e2":6}');
    expect(user.favorites.size).toBe(2);
    expect(user.records.get('e2')).toBe(6);
    expect(listener).toHaveBeenCalledTimes(3);
  });
});

describe('watchStorage', () => {
  it.each([
    ['той самий ключ', 'demo', 1],
    ['сховище очищено повністю (key null)', null, 1],
    ['ключ іншого проєкту', 'other', 0],
  ])('%s', (_label, key, calls) => {
    const onChange = vi.fn();
    watchStorage('demo', onChange);
    window.dispatchEvent(new StorageEvent('storage', { key }));
    expect(onChange).toHaveBeenCalledTimes(calls);
  });

  it.each([
    ["сторінка, відновлена з пам'яті браузера, перечитує значення", true, 1],
    ['звичайне відкриття - ні', false, 0],
  ])('%s', (_label, persisted, calls) => {
    const onChange = vi.fn();
    watchStorage('demo', onChange);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted }));
    expect(onChange).toHaveBeenCalledTimes(calls);
  });
});
