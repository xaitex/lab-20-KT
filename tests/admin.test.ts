import { beforeEach, describe, expect, it } from 'vitest';
import { renderAdminTable } from '../src/admin-table.js';
import { openDescription, updateDescriptionRequirement } from '../src/description-requirement.js';
import type { DescriptionView } from '../src/description-requirement.js';
import { requireElement } from '../src/dom.js';
import { clearStatus, setPending, showStatus } from '../src/form-state.js';
import { findExercise } from './helpers.js';
import { openAdmin } from './pages.js';

beforeEach(openAdmin);

it('таблиця: посилання редагування й перегляду містять id вправи', () => {
  const body = requireElement('#exercises-table tbody', HTMLTableSectionElement);
  renderAdminTable(body, [findExercise('e1'), findExercise('e2')]);
  expect(body.rows).toHaveLength(2);
  const links = Array.from(body.rows[0]?.querySelectorAll('a') ?? [], (link) => link.search);
  expect(links).toEqual(['?id=e1', '?id=e1']);
  expect(body.querySelector('a')?.textContent).toContain(findExercise('e1').title);
});

describe('стан форми', () => {
  it('під час запиту кнопки вимкнено, після - знову доступні', () => {
    const form = requireElement('#exercise-form', HTMLFormElement);
    const buttons = Array.from(form.querySelectorAll('button'));
    setPending(form, true);
    expect(form.getAttribute('aria-busy')).toBe('true');
    expect(buttons.every((button) => button.disabled)).toBe(true);
    setPending(form, false);
    expect(form.hasAttribute('aria-busy')).toBe(false);
    expect(buttons.some((button) => button.disabled)).toBe(false);
  });

  it('повідомлення має вид і текст', () => {
    const status = requireElement('#form-status', HTMLElement);
    showStatus(status, 'success', 'Збережено');
    expect(status.dataset.kind).toBe('success');
    expect(status.textContent).toBe('Збережено');
    clearStatus(status);
    expect(status.textContent).toBe('');
  });
});

describe('поле опису залежить від рівня', () => {
  let view: DescriptionView;

  beforeEach(() => {
    view = {
      input: requireElement('#add-description', HTMLTextAreaElement),
      hint: requireElement('#add-description-hint', HTMLElement),
      field: requireElement('#add-description-field', HTMLElement),
      openButton: requireElement('#add-description-open', HTMLButtonElement),
    };
  });

  it.each([
    ['advanced', '', true, true],
    ['beginner', '', false, false],
    ['beginner', 'Уже введено', false, true],
  ] as const)(
    "рівень %s, текст «%s»: обов'язкове %s, видиме %s",
    (level, text, required, visible) => {
      view.input.value = text;
      updateDescriptionRequirement(level, view);
      expect(view.input.required).toBe(required);
      expect(view.field.hidden).toBe(!visible);
      expect(view.openButton.hidden).toBe(visible);
    },
  );

  it('кнопка відкриває поле й переводить у нього фокус', () => {
    updateDescriptionRequirement('beginner', view);
    openDescription(view);
    expect(view.field.hidden).toBe(false);
    expect(document.activeElement).toBe(view.input);
  });
});
