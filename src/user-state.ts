// Вибране й особисті рекорди поточної сторінки (ЛР19): копія в пам'яті, запис у сховище й оновлення,
// коли їх змінила інша вкладка. DOM тут немає: сторінки підписуються на зміни й малюють самі
import {
  FAVORITES_KEY,
  loadFavorites,
  loadRecords,
  RECORDS_KEY,
  saveFavorites,
  saveRecords,
  setRecord,
  toggleId,
} from './storage.js';
import type { Records } from './storage.js';

// Викликає onChange, коли значення ключа змінила інша вкладка (у вкладці, що внесла зміну, події storage
// немає). key null - сховище очистили повністю. Сторінка, відновлена кнопкою «Назад» з пам'яті браузера,
// пропустила події, що сталися без неї, тому перечитує значення сама
export function watchStorage(key: string, onChange: () => void): void {
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) {
      onChange();
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      onChange();
    }
  });
}

export interface UserState {
  readonly favorites: ReadonlySet<string>;
  readonly records: Records;
  toggleFavorite(id: string): void;
  setRecord(id: string, reps: number | null): boolean; // false - записати не вдалося
  forget(id: string): void; // вправу видалено з каталогу
  subscribe(listener: () => void): void; // виклик одразу й після кожної зміни
}

// onSave отримує результат кожного запису. Якщо записати не вдалося, вибір діє до закриття сторінки
export function createUserState(
  storage: Storage | null,
  onSave: (saved: boolean) => void,
): UserState {
  let favorites = loadFavorites(storage);
  let records = loadRecords(storage);
  const listeners: (() => void)[] = [];

  function notify(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  function changeFavorites(next: ReadonlySet<string>): void {
    favorites = next;
    onSave(saveFavorites(storage, next));
    notify();
  }

  function changeRecords(next: Records): boolean {
    records = next;
    const saved = saveRecords(storage, next);
    onSave(saved);
    notify();
    return saved;
  }

  watchStorage(FAVORITES_KEY, () => {
    favorites = loadFavorites(storage);
    notify();
  });
  watchStorage(RECORDS_KEY, () => {
    records = loadRecords(storage);
    notify();
  });

  return {
    get favorites() {
      return favorites;
    },
    get records() {
      return records;
    },
    toggleFavorite(id) {
      changeFavorites(toggleId(favorites, id));
    },
    setRecord(id, reps) {
      return changeRecords(setRecord(records, id, reps));
    },
    forget(id) {
      if (favorites.has(id)) {
        changeFavorites(toggleId(favorites, id));
      }
      if (records.has(id)) {
        changeRecords(setRecord(records, id, null));
      }
    },
    subscribe(listener) {
      listeners.push(listener);
      listener();
    },
  };
}
