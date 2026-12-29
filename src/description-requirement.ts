// Варіант 8: обов'язковість опису техніки залежить від рівня складності.
// Для рівня «Високий» текстова область отримує властивість required, і порожній опис
// дає вбудовану помилку valueMissing; підказка під полем змінюється разом із нею.
// З ЛР18 поле з'являється разом з обов'язковістю, а необов'язкове відкриває кнопка.
// Анімацію появи й зникнення задає CSS для атрибута hidden, тут лише стан
import { isLevel } from './guards.js';
import type { Level } from './types/exercise.js';

const OPTIONAL_HINT =
  "Необов'язкове. Якщо заповнюєте, від 20 до 1000 символів. Для рівня «Високий» обов'язкове і довше за 50 символів.";
const REQUIRED_HINT =
  "Обов'язкове для рівня «Високий»: опишіть техніку довше за 50 символів (не більше 1000).";

// Рівень, вибраний у групі перемикачів difficulty, або null (нічого не вибрано
// чи значення змінено в DevTools). namedItem повертає RadioNodeList | Element | null
export function readSelectedLevel(form: HTMLFormElement): Level | null {
  const group = form.elements.namedItem('difficulty');
  const value = group instanceof RadioNodeList ? group.value : '';
  return isLevel(value) ? value : null;
}

export function describeDescriptionHint(level: Level | null): string {
  return level === 'advanced' ? REQUIRED_HINT : OPTIONAL_HINT;
}

export interface DescriptionView {
  input: HTMLTextAreaElement; // точний тип: в Element немає властивості required
  hint: HTMLElement;
  field: HTMLElement; // обгортка поля з підписом, підказкою й помилкою
  openButton: HTMLButtonElement;
}

function toggleField({ field, openButton }: DescriptionView, visible: boolean): void {
  field.hidden = !visible;
  openButton.hidden = visible;
}

// Заповнене поле не ховається за жодного рівня: введений текст не повинен зникати з очей,
// а схований опис з помилкою не дав би надіслати форму
export function updateDescriptionRequirement(level: Level | null, view: DescriptionView): void {
  view.input.required = level === 'advanced';
  view.hint.textContent = describeDescriptionHint(level);
  toggleField(view, view.input.required || view.input.value !== '');
}

// Кнопка зникає, тож фокус переходить у поле, яке вона відкрила
export function openDescription(view: DescriptionView): void {
  toggleField(view, true);
  view.input.focus();
}

// Ціль події change - перемикач рівня складності
export function isDifficultyRadio(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement && target.type === 'radio' && target.name === 'difficulty'
  );
}
