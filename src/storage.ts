// Збереження стану користувача в браузері (ЛР19): вибране, особисті рекорди й тема.
// Каталог, фільтри й секрети тут не зберігаються: дані вправ приходять із сервісу, стан фільтрів - в адресі.
// Збережене значення - дані ззовні: його міг змінити користувач у DevTools, інша вкладка або
// попередня версія сайту. Тому рядок розбирається в unknown і проходить функції-перевірки,
// а непридатне значення замінюється початковим
import { isRecord } from './parse.js';

// Усі сайти xaitex.github.io мають одне спільне сховище, тому ключ починається з назви проєкту.
// v1 - версія формату: якщо він зміниться, новий код читатиме v2 і не сплутає старі дані з новими
export const FAVORITES_KEY = 'strength-athlete:favorites:v1';
export const RECORDS_KEY = 'strength-athlete:records:v1';
export const THEME_KEY = 'strength-athlete:theme:v1';

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

// Особисті рекорди (варіант 8): ідентифікатор вправи -> кількість повторень
export type Records = ReadonlyMap<string, number>;

// ---------- Розбір і серіалізація ----------

// null - значення немає або це не JSON. Для всіх форматів тут null однаково непридатний
function parseJson(text: string | null): unknown {
  if (text === null) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function parseFavorites(text: string | null): ReadonlySet<string> {
  const data = parseJson(text);
  return isStringArray(data) ? new Set(data) : new Set();
}

// Впорядкований масив: однаковий набір завжди дає однаковий рядок
export function serializeFavorites(ids: ReadonlySet<string>): string {
  return JSON.stringify([...ids].toSorted());
}

// Рекорд - ціле число повторень від 1
export function isRecordReps(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;
}

// Записи незалежні один від одного: через один пошкоджений рекорд решта не зникає
export function parseRecords(text: string | null): Records {
  const data = parseJson(text);
  if (!isRecord(data)) {
    return new Map();
  }
  return new Map(
    Object.entries(data).filter((entry): entry is [string, number] => isRecordReps(entry[1])),
  );
}

export function serializeRecords(records: Records): string {
  return JSON.stringify(
    Object.fromEntries([...records].toSorted(([a], [b]) => a.localeCompare(b))),
  );
}

// Тема - звичайний рядок без JSON: його читає ще й скрипт у partials/theme-script.html
export function parseTheme(text: string | null): Theme {
  return THEMES.find((theme) => theme === text) ?? 'system';
}

// ---------- Зміна стану: нове значення, вхідне лишається тим самим ----------

export function toggleId(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);
  if (!next.delete(id)) {
    next.add(id);
  }
  return next;
}

// reps null - вилучити рекорд
export function setRecord(records: Records, id: string, reps: number | null): Records {
  const next = new Map(records);
  if (reps === null) {
    next.delete(id);
  } else {
    next.set(id, reps);
  }
  return next;
}

// ---------- Звернення до сховища ----------

// Якщо збереження даних для сайту заборонено, виняток SecurityError кидає вже саме звернення
// до window.localStorage, ще до getItem. null - сховища немає, сайт працює без збереження
export function getStorage(kind: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return window[kind];
  } catch {
    return null;
  }
}

export function readItem(storage: Storage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

// false - зберегти не вдалося (сховище заборонене або переповнене): сторінка працює далі,
// а код, що викликав функцію, повідомляє про це користувачеві
export function writeItem(storage: Storage | null, key: string, value: string): boolean {
  if (storage === null) {
    return false;
  }
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadFavorites(storage: Storage | null): ReadonlySet<string> {
  return parseFavorites(readItem(storage, FAVORITES_KEY));
}

export function saveFavorites(storage: Storage | null, ids: ReadonlySet<string>): boolean {
  return writeItem(storage, FAVORITES_KEY, serializeFavorites(ids));
}

export function loadRecords(storage: Storage | null): Records {
  return parseRecords(readItem(storage, RECORDS_KEY));
}

export function saveRecords(storage: Storage | null, records: Records): boolean {
  return writeItem(storage, RECORDS_KEY, serializeRecords(records));
}

export function loadTheme(storage: Storage | null): Theme {
  return parseTheme(readItem(storage, THEME_KEY));
}

export function saveTheme(storage: Storage | null, theme: Theme): boolean {
  return writeItem(storage, THEME_KEY, theme);
}
