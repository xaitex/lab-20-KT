// Точка входу сторінки адміністрування: таблиця вправ і створення вправи. Знаходить форму, формує
// контекст валідації, реєструє обробники подій форми й викликає функції інших модулів.
import { renderAdminTable } from './admin-table.js';
import { compareByTitle } from './collection.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { requireElement } from './dom.js';
import { buildDetailsUrl, toLocalIsoDate } from './format.js';
import { initHeader } from './header.js';
import { readText } from './form-values.js';
import { EXERCISE_DEPENDENTS_MAP, EXERCISE_RULE_MAP } from './validators.js';
import { createFormValidation } from './form-validation.js';
import { describeParseError, formDataToItem } from './form-data.js';
import { clearStatus, setPending, showStatus } from './form-state.js';
import { toNewExercise } from './item-draft.js';
import { describeError } from './load-state.js';
import { withNotice } from './notice.js';
import {
  isDifficultyRadio,
  openDescription,
  readSelectedLevel,
  updateDescriptionRequirement,
} from './description-requirement.js';
import type { DescriptionView } from './description-requirement.js';
import type { ValidationContext } from './types/validation.js';
import type { Exercise, NewExercise } from './types/exercise.js';

const form = requireElement('#exercise-form', HTMLFormElement);
const summary = requireElement('#exercise-form-errors', HTMLDivElement);
const table = requireElement('#exercises-table', HTMLTableElement);
const tableBody = requireElement('tbody', HTMLTableSectionElement, table);
const description: DescriptionView = {
  input: requireElement('#add-description', HTMLTextAreaElement, form),
  hint: requireElement('#add-description-hint', HTMLParagraphElement, form),
  field: requireElement('#add-description-field', HTMLDivElement, form),
  openButton: requireElement('#add-description-open', HTMLButtonElement, form),
};

const loadStatus = requireElement('#admin-status', HTMLParagraphElement);
const formStatus = requireElement('#form-status', HTMLParagraphElement);
const submitButton = requireElement('button[type="submit"]', HTMLButtonElement, form);
const service = createService(
  readDataSource(new URL(window.location.href)),
  window.location.search,
);

// Каталог з сервісу - для таблиці й правил унікальності назви й коду.
// Поки його немає, форму надіслати не можна
let exercises: readonly Exercise[] = [];

async function loadExercises(): Promise<void> {
  submitButton.disabled = true;
  loadStatus.textContent = 'Завантаження вправ каталогу...';
  try {
    exercises = await service.getItems();
    renderAdminTable(tableBody, exercises.toSorted(compareByTitle));
    loadStatus.textContent = '';
    submitButton.disabled = false;
  } catch (error) {
    loadStatus.textContent =
      'Не вдалося завантажити каталог: без нього не можна перевірити унікальність назви й коду. Оновіть сторінку.';
    console.error(error);
  } finally {
    table.removeAttribute('aria-busy');
  }
}

// Вправу вже створено, браузер відкриває її сторінку. На повільній мережі це триває секунди,
// а кнопки після операції знову доступні: без цієї позначки ще одне натискання створило б дублікат
let created = false;

// Після успіху - сторінка нової вправи за id, який призначив сервер. replace, а не assign:
// кнопка «Назад» не поверне заповнену форму, з якої вправу можна було б додати вдруге
async function createExercise(item: NewExercise): Promise<void> {
  setPending(form, true);
  showStatus(formStatus, 'pending', 'Збереження...');
  try {
    const saved = await service.createItem(item);
    created = true;
    showStatus(formStatus, 'success', 'Вправу додано. Відкриваємо її сторінку...');
    window.location.replace(withNotice(buildDetailsUrl(saved.id), 'created'));
  } catch (error) {
    console.error(error);
    showStatus(formStatus, 'error', `Вправу не додано. ${describeError(error).message}`);
  } finally {
    setPending(form, false);
  }
  if (!created) {
    submitButton.focus(); // вимкнена кнопка втратила фокус
  }
}

// Контекст будується під час кожної перевірки: значення залежних полів і дата актуальні
function getContext(): ValidationContext {
  const data = new FormData(form);
  return {
    items: exercises,
    currentId: null,
    today: toLocalIsoDate(new Date()),
    values: { sets: readText(data, 'sets'), difficulty: readText(data, 'difficulty') },
  };
}

const validation = createFormValidation({
  form,
  rules: EXERCISE_RULE_MAP,
  getContext,
  summary,
  dependents: EXERCISE_DEPENDENTS_MAP,
});

// Без JavaScript атрибута novalidate немає і форму перевіряє браузер
form.noValidate = true;

form.addEventListener('input', validation.onInput);
// Обробник рівня складності зареєстровано першим: перевірка change бачить уже оновлений required
form.addEventListener('change', (event) => {
  if (isDifficultyRadio(event.target)) {
    updateDescriptionRequirement(readSelectedLevel(form), description);
  }
});
form.addEventListener('change', validation.onChange);
form.addEventListener('focusout', validation.onFocusOut);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (created) {
    return;
  }
  clearStatus(formStatus);
  if (!validation.validateAll()) {
    return;
  }
  const result = formDataToItem(new FormData(form));
  if (!result.ok) {
    validation.showError(result.field, describeParseError(result.field));
    return;
  }
  void createExercise(toNewExercise(result.item));
});
// Подія reset настає до повернення полів до початкових значень; у початковому стані
// рівень не вибрано, тож опис знову необов'язковий
form.addEventListener('reset', () => {
  validation.reset();
  clearStatus(formStatus);
  description.input.value = '';
  updateDescriptionRequirement(null, description);
});
description.openButton.addEventListener('click', () => {
  openDescription(description);
});
summary.addEventListener('click', validation.onSummaryClick);

// pageshow, а не одразу: після перезавантаження чи кнопки «Назад» браузер повертає введені значення,
// і поле опису має відповідати їм
window.addEventListener('pageshow', () => {
  updateDescriptionRequirement(readSelectedLevel(form), description);
});
initHeader();
void loadExercises();
