import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FAVORITES_KEY,
  getStorage,
  isRecordReps,
  loadFavorites,
  loadRecords,
  loadTheme,
  parseFavorites,
  parseRecords,
  parseTheme,
  readItem,
  RECORDS_KEY,
  saveFavorites,
  saveRecords,
  saveTheme,
  serializeFavorites,
  serializeRecords,
  setRecord,
  THEME_KEY,
  toggleId,
  writeItem,
} from '../src/storage.js';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function fillStorage(): void {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Сховище переповнене', 'QuotaExceededError');
  });
}

describe('parseFavorites', () => {
  it('читає масив ідентифікаторів без повторів', () => {
    expect([...parseFavorites('["e4","e1","e4"]')]).toEqual(['e4', 'e1']);
  });

  it.each([
    ['значення немає', null],
    ['порожній рядок', ''],
    ['некоректний JSON', '{broken'],
    ['не масив', '{"a":1}'],
    ['масив не рядків', '[1,2]'],
    ['null', 'null'],
  ])('повертає порожню множину: %s', (_label, text) => {
    expect(parseFavorites(text).size).toBe(0);
  });
});

describe('parseRecords', () => {
  it('зберігає правильні записи, а пошкоджені відкидає', () => {
    const text = '{"e1":12,"e2":0,"e3":-5,"e4":2.5,"e5":"7","e6":null,"e7":1}';
    expect([...parseRecords(text)]).toEqual([
      ['e1', 12],
      ['e7', 1],
    ]);
  });

  it.each([
    ['значення немає', null],
    ['некоректний JSON', '{broken'],
    ['масив', '[5]'],
    ['число', '12'],
  ])('повертає порожній набір: %s', (_label, text) => {
    expect(parseRecords(text).size).toBe(0);
  });
});

describe('isRecordReps', () => {
  it.each([1, 12, 1000])('%d - можливий рекорд', (value) => {
    expect(isRecordReps(value)).toBe(true);
  });

  it.each([0, -1, 2.5, 2 ** 53, Number.NaN, Number.POSITIVE_INFINITY, '12', null, undefined])(
    '%s - не рекорд',
    (value) => {
      expect(isRecordReps(value)).toBe(false);
    },
  );
});

describe('parseTheme', () => {
  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
    ['system', 'system'],
    ['purple', 'system'],
    [null, 'system'],
  ])('%s -> %s', (text, expected) => {
    expect(parseTheme(text)).toBe(expected);
  });
});

describe('серіалізація', () => {
  it('впорядковує вибране, тож однаковий вибір дає однаковий текст', () => {
    expect(serializeFavorites(new Set(['e4', 'e1']))).toBe('["e1","e4"]');
    expect(serializeFavorites(new Set(['e1', 'e4']))).toBe('["e1","e4"]');
  });

  it('рекорди після запису й розбору ті самі', () => {
    const records = new Map([
      ['e4', 8],
      ['e1', 12],
    ]);
    expect(serializeRecords(records)).toBe('{"e1":12,"e4":8}');
    expect(parseRecords(serializeRecords(records))).toEqual(records);
  });
});

describe('зміна стану', () => {
  it('toggleId додає й вилучає, не змінюючи вхідної множини', () => {
    const ids = new Set(['e1']);
    expect([...toggleId(ids, 'e2')]).toEqual(['e1', 'e2']);
    expect([...toggleId(ids, 'e1')]).toEqual([]);
    expect([...ids]).toEqual(['e1']);
  });

  it('setRecord записує, замінює й вилучає рекорд, не змінюючи вхідного набору', () => {
    const records = new Map([['e1', 10]]);
    expect(setRecord(records, 'e1', 12).get('e1')).toBe(12);
    expect(setRecord(records, 'e2', 5).size).toBe(2);
    expect(setRecord(records, 'e1', null).size).toBe(0);
    expect(records).toEqual(new Map([['e1', 10]]));
  });
});

describe('читання й запис', () => {
  it('стан зберігається під ключами з префіксом проєкту й версією', () => {
    expect(saveFavorites(localStorage, new Set(['e4', 'e1']))).toBe(true);
    expect(saveRecords(localStorage, new Map([['e1', 12]]))).toBe(true);
    expect(saveTheme(localStorage, 'dark')).toBe(true);
    expect(localStorage.getItem('strength-athlete:favorites:v1')).toBe('["e1","e4"]');
    expect(localStorage.getItem('strength-athlete:records:v1')).toBe('{"e1":12}');
    expect(localStorage.getItem('strength-athlete:theme:v1')).toBe('dark');
    expect([...loadFavorites(localStorage)]).toEqual(['e1', 'e4']);
    expect(loadRecords(localStorage).get('e1')).toBe(12);
    expect(loadTheme(localStorage)).toBe('dark');
  });

  it('пошкоджені дані дають значення за замовчуванням без повідомлень у консолі', () => {
    const consoleError = vi.spyOn(console, 'error');
    for (const key of [FAVORITES_KEY, RECORDS_KEY, THEME_KEY]) {
      localStorage.setItem(key, '{broken');
    }
    expect(loadFavorites(localStorage).size).toBe(0);
    expect(loadRecords(localStorage).size).toBe(0);
    expect(loadTheme(localStorage)).toBe('system');
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('переповнене сховище: запис повертає false, а не кидає виняток', () => {
    fillStorage();
    expect(saveFavorites(localStorage, new Set(['e1']))).toBe(false);
    expect(saveRecords(localStorage, new Map([['e1', 1]]))).toBe(false);
    expect(saveTheme(localStorage, 'light')).toBe(false);
  });

  it('виняток під час читання - те саме, що відсутнє значення', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Заборонено', 'SecurityError');
    });
    expect(readItem(localStorage, THEME_KEY)).toBeNull();
  });

  it('відсутній ключ - null, а не порожній рядок', () => {
    expect(readItem(localStorage, 'немає')).toBeNull();
    expect(readItem(null, THEME_KEY)).toBeNull();
  });

  it('без сховища читаються значення за замовчуванням, а запис повертає false', () => {
    expect(loadFavorites(null).size).toBe(0);
    expect(loadTheme(null)).toBe('system');
    expect(writeItem(null, THEME_KEY, 'dark')).toBe(false);
  });
});

describe('getStorage', () => {
  it('повертає сховище вказаного виду', () => {
    expect(getStorage('localStorage')).toBe(localStorage);
    expect(getStorage('sessionStorage')).toBe(sessionStorage);
  });

  it('повертає null, якщо налаштування браузера забороняють сховище', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Заборонено', 'SecurityError');
    });
    expect(getStorage('localStorage')).toBeNull();
  });
});
