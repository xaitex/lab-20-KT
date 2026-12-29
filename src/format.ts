// Чисті функції: отримують значення, повертають рядок; DOM не чіпають.
import type { Level, MuscleGroup } from './types/exercise.js';

// Адреса сторінки деталей: значення id кодується автоматично
export function buildDetailsUrl(id: string, base: string = window.location.href): string {
  const url = new URL('details.html', base);
  url.searchParams.set('id', id);
  return url.href;
}

// ---------- Підписи значень переліків ----------

// Вичерпна перевірка: у гілці default змінна має тип never, бо всі значення вже оброблено.
// Якщо до переліку додати значення без case, компілятор назве його в помилці.
// Під час виконання модулі, що ще лишилися на JavaScript, можуть передати будь-який рядок:
// замість винятку повертається саме значення, як і в запасному варіанті з ЛР9
export function categoryLabel(category: MuscleGroup): string {
  switch (category) {
    case 'legs':
      return 'Ноги та сідниці';
    case 'chest':
      return "Грудні м'язи";
    case 'back':
      return "М'язи спини";
    case 'shoulders':
      return 'Плечовий пояс';
    case 'core':
      return 'Кор та стабілізатори';
    case 'arms':
      return 'Руки (біцепс і трицепс)';
    default: {
      const unknownCategory: never = category;
      return String(unknownCategory);
    }
  }
}

// Підпис рівня складності (вичерпна перевірка варіанта 8)
export function levelLabel(level: Level): string {
  switch (level) {
    case 'beginner':
      return 'Початковий';
    case 'intermediate':
      return 'Середній';
    case 'advanced':
      return 'Високий';
    default: {
      const unknownLevel: never = level;
      return String(unknownLevel);
    }
  }
}

// ---------- Форматування засобами Intl ----------
const numberFormat = new Intl.NumberFormat('uk-UA');
// timeZone: 'UTC': рядок '2026-09-01' розбирається як північ UTC, і в тому самому поясі
// його треба форматувати, інакше в поясах західніше UTC дата стала б на день меншою
const dateFormat = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'long', timeZone: 'UTC' });
const pluralRules = new Intl.PluralRules('uk-UA');

// Форми слова для категорій, які використовує українська мова
export interface PluralForms {
  one: string; // 1, 21, 31 ...
  few: string; // 2-4, 22-24 ...
  many: string; // 0, 5-20, 25-30 ...
  other: string; // дробові числа: 1,5
}

export const LIFT_FORMS: PluralForms = {
  one: 'підйом',
  few: 'підйоми',
  many: 'підйомів',
  other: 'підйому',
};
export const SET_FORMS: PluralForms = {
  one: 'підхід',
  few: 'підходи',
  many: 'підходів',
  other: 'підходу',
};
export const REPETITION_FORMS: PluralForms = {
  one: 'повторення',
  few: 'повторення',
  many: 'повторень',
  other: 'повторення',
};
export const MINUTE_FORMS: PluralForms = {
  one: 'хвилина',
  few: 'хвилини',
  many: 'хвилин',
  other: 'хвилини',
};
export const EXERCISE_FORMS: PluralForms = {
  one: 'вправа',
  few: 'вправи',
  many: 'вправ',
  other: 'вправи',
};

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(isoDate));
}

// Форма слова для числа. select повертає будь-яку з шести категорій Unicode (LDMLPluralRule),
// а в об'єкті форм їх чотири: категорії zero і two (їх немає в українській) звужуються до other
export function pluralize(count: number, forms: PluralForms): string {
  const rule = pluralRules.select(count);
  switch (rule) {
    case 'one':
    case 'few':
    case 'many':
      return forms[rule];
    default:
      return forms.other;
  }
}

// «25 підйомів (5×5)»: загальний обсяг і схема «підходи × повторення»
export function formatReps(reps: number, sets: number): string {
  return `${formatNumber(reps)} ${pluralize(reps, LIFT_FORMS)} (${formatNumber(sets)}×${formatNumber(reps / sets)})`;
}

// «8-10 повторень» або «5 повторень»; форма слова - за верхньою межею
export function formatRange(from: number, to: number, forms: PluralForms): string {
  const value = from === to ? formatNumber(to) : `${formatNumber(from)}-${formatNumber(to)}`;
  return `${value} ${pluralize(to, forms)}`;
}

// «65-70 %», 0 - робота з вагою власного тіла
export function formatIntensity(from: number, to: number): string {
  if (to === 0) {
    return 'власна вага';
  }
  return from === to ? `${formatNumber(from)} %` : `${formatNumber(from)}-${formatNumber(to)} %`;
}

// «Особистий рекорд: 12 повторень»
export function formatRecord(reps: number): string {
  return `Особистий рекорд: ${formatNumber(reps)} ${pluralize(reps, REPETITION_FORMS)}`;
}

export function formatFavorites(count: number): string {
  return `У вибраному ${formatNumber(count)} ${pluralize(count, EXERCISE_FORMS)}`;
}

// Середнє значення округлюється до однієї цифри після коми: «31,9»
const averageFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });

export function formatAverage(value: number): string {
  return averageFormat.format(value);
}

// null у статистиці означає «немає даних» (порожній список): замість числа - прочерк
export function formatStat(
  value: number | null,
  formatter: (value: number) => string = formatNumber,
): string {
  return value === null ? '-' : formatter(value);
}

// Повідомлення в живій області над каталогом: «Знайдено вправ: 6 із 15»
// Форми слова після «знайдено»: знайдено 1 вправу, 3 вправи, 5 вправ, 1,5 вправи
export const FOUND_FORMS: PluralForms = {
  one: 'вправу',
  few: 'вправи',
  many: 'вправ',
  other: 'вправи',
};

// Статус каталогу після завантаження з сервісу: «Знайдено 5 вправ»
export function formatFound(found: number): string {
  return `Знайдено ${formatNumber(found)} ${pluralize(found, FOUND_FORMS)}`;
}

// «Знайдено 15 вправ, сторінка 2 з 3»; для однієї сторінки - без номера
export function formatFoundPage({
  total,
  page,
  pages,
}: {
  total: number;
  page: number;
  pages: number;
}): string {
  return pages > 1
    ? `${formatFound(total)}, сторінка ${formatNumber(page)} з ${formatNumber(pages)}`
    : formatFound(total);
}

// Місцева дата й час у форматах полів date і datetime-local: '2026-12-04', '2026-12-04T18:30'.
// Дата передається параметром, тож функції чисті; new Date() викликає лише точка входу
const pad = (value: number): string => String(value).padStart(2, '0');

export function toLocalIsoDate(date: Date): string {
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toLocalIsoDateTime(date: Date): string {
  return `${toLocalIsoDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Значення поля datetime-local без зміщення розбирається як місцевий час: «12 грудня 2026 р. о 18:00»
const dateTimeFormat = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'long', timeStyle: 'short' });

export function formatDateTime(localIsoDateTime: string): string {
  return dateTimeFormat.format(new Date(localIsoDateTime));
}
