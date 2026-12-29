import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exercises } from '../src/data.js';
import { requireElement } from '../src/dom.js';
import { fillForm, formDataToItem } from '../src/form-data.js';
import { createFormValidation } from '../src/form-validation.js';
import type { FormValidation } from '../src/form-validation.js';
import { EXERCISE_DEPENDENTS_MAP, EXERCISE_RULE_MAP } from '../src/validators.js';
import { findExercise } from './helpers.js';
import { openAdmin } from './pages.js';

let form: HTMLFormElement;
let summary: HTMLElement;
let validation: FormValidation;

const field = (name: string): HTMLInputElement =>
  requireElement(`[name="${name}"]`, HTMLInputElement, form);

function type(name: string, value: string): void {
  field(name).value = value;
  field(name).dispatchEvent(new InputEvent('input', { bubbles: true }));
}

const leave = (name: string): void => {
  field(name).dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
};

const errorOf = (name: string): string | undefined =>
  field(name).closest('.form__field')?.querySelector('.form__error')?.textContent;

beforeEach(() => {
  openAdmin();
  form = requireElement('#exercise-form', HTMLFormElement);
  summary = requireElement('#exercise-form-errors', HTMLDivElement);
  validation = createFormValidation({
    form,
    summary,
    rules: EXERCISE_RULE_MAP,
    dependents: EXERCISE_DEPENDENTS_MAP,
    getContext: () => ({
      items: exercises,
      currentId: null,
      today: '2026-12-11',
      values: { sets: field('sets').value, difficulty: 'beginner' },
    }),
  });
  form.addEventListener('input', validation.onInput);
  form.addEventListener('change', validation.onChange);
  form.addEventListener('focusout', validation.onFocusOut);
  summary.addEventListener('click', validation.onSummaryClick);
});

describe('момент перевірки', () => {
  it("помилка з'являється після виходу з поля, а зникає одразу після виправлення", () => {
    type('code', 'SQ-001');
    expect(errorOf('code')).toBe('');
    leave('code');
    expect(errorOf('code')).toContain('уже має вправа');
    expect(field('code').getAttribute('aria-invalid')).toBe('true');
    type('code', 'SQ-999');
    expect(errorOf('code')).toBe('');
    expect(field('code').hasAttribute('aria-invalid')).toBe(false);
  });

  it('зміна кількості підходів повторно перевіряє обсяг, на якому вже є помилка', () => {
    type('sets', '4');
    type('reps', '30');
    leave('reps');
    expect(errorOf('reps')).toContain('наприклад 32');
    type('sets', '5');
    expect(errorOf('reps')).toBe('');
  });
});

describe('надсилання', () => {
  it('порожня форма: зведення з посиланнями на поля отримує фокус', () => {
    expect(validation.validateAll()).toBe(false);
    expect(summary.hidden).toBe(false);
    expect(document.activeElement).toBe(summary);
    const links = summary.querySelectorAll('a');
    expect(links.length).toBeGreaterThan(3);
    expect(links[0]?.textContent).toContain(': ');
  });

  it('посилання зведення переводить фокус на поле', () => {
    Object.assign(Element.prototype, { scrollIntoView: vi.fn() }); // у jsdom немає макета
    validation.validateAll();
    summary.querySelector('a')?.click();
    expect(document.activeElement).toBeInstanceOf(HTMLInputElement);
  });

  it('форма, заповнена вправою з новими назвою й кодом, проходить перевірку', () => {
    const item = { ...findExercise('e2'), title: 'Жим у тренажері Сміта', code: 'SM-001' };
    fillForm(form, item);
    expect(validation.validateAll()).toBe(true);
    expect(summary.hidden).toBe(true);
    expect(formDataToItem(new FormData(form))).toMatchObject({
      ok: true,
      item: { title: item.title, code: item.code, reps: item.reps, isBase: item.isBase },
    });
  });

  it('reset прибирає всі помилки', () => {
    validation.validateAll();
    validation.reset();
    expect(summary.hidden).toBe(true);
    expect(form.querySelectorAll('[aria-invalid]')).toHaveLength(0);
  });

  it('showError показує помилку перетворення даних', () => {
    validation.showError('sets', 'Введіть ціле число');
    expect(errorOf('sets')).toBe('Введіть ціле число');
    expect(summary.querySelectorAll('li')).toHaveLength(1);
  });
});
