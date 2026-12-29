// Точка входу сторінки редагування: завантажує вправу за параметром id, заповнює форму,
// формує контекст валідації, реєструє обробники подій форми й надсилає зміни через сервіс.
import { readDataSource } from './config.js';
import { askConfirmation } from './confirm-dialog.js';
import { createService } from './create-service.js';
import { NotFoundError } from './errors.js';
import { requireElement } from './dom.js';
import { toLocalIsoDate } from './format.js';
import { initHeader } from './header.js';
import { readText } from './form-values.js';
import { readItemId } from './details.js';
import { buildPageTitle } from './page-meta.js';
import { EXERCISE_DEPENDENTS_MAP, EXERCISE_RULE_MAP } from './validators.js';
import { createFormValidation } from './form-validation.js';
import { describeParseError, fillForm, formDataToItem } from './form-data.js';
import { clearStatus, setPending, showStatus } from './form-state.js';
import { diffItem, isEmptyPatch } from './item-diff.js';
import { mergeDraft } from './item-draft.js';
import { describeError } from './load-state.js';
import { withNotice } from './notice.js';
import {
  isDifficultyRadio,
  openDescription,
  readSelectedLevel,
  updateDescriptionRequirement,
} from './description-requirement.js';
import type { DescriptionView } from './description-requirement.js';
import type { Exercise } from './types/exercise.js';
import type { ExercisePatch } from './types/exercise-patch.js';
import type { ValidationContext } from './types/validation.js';

const form = requireElement('#exercise-edit-form', HTMLFormElement);
const summary = requireElement('#exercise-edit-form-errors', HTMLDivElement);
const heading = requireElement('#edit-heading', HTMLHeadingElement);
const crumb = requireElement('#edit-crumb', HTMLLIElement);
const intro = requireElement('#edit-intro', HTMLParagraphElement);
const notFound = requireElement('#edit-not-found', HTMLDivElement);
const notFoundText = requireElement('#edit-not-found-text', HTMLParagraphElement);
const backLink = requireElement('#edit-back', HTMLParagraphElement);
const description: DescriptionView = {
  input: requireElement('#edit-description', HTMLTextAreaElement, form),
  hint: requireElement('#edit-description-hint', HTMLParagraphElement, form),
  field: requireElement('#edit-description-field', HTMLDivElement, form),
  openButton: requireElement('#edit-description-open', HTMLButtonElement, form),
};
const loadStatus = requireElement('#admin-status', HTMLParagraphElement);
const formStatus = requireElement('#form-status', HTMLParagraphElement);
const submitButton = requireElement('button[type="submit"]', HTMLButtonElement, form);
const deleteButton = requireElement('#delete-button', HTMLButtonElement, form);
const deleteDialog = requireElement('#delete-dialog', HTMLDialogElement);
const deleteName = requireElement('#delete-name', HTMLElement, deleteDialog);
const user = initHeader();
const service = createService(
  readDataSource(new URL(window.location.href)),
  window.location.search,
);

function showNotFound(rawId: string | null): void {
  form.hidden = true;
  intro.hidden = true;
  backLink.hidden = true; // у повідомленні вже є посилання на каталог і адміністрування
  notFound.hidden = false;
  notFoundText.textContent =
    rawId === null || rawId === ''
      ? 'В адресі сторінки не вказано ідентифікатор вправи.'
      : `Вправи з ідентифікатором «${rawId}» немає в каталозі. Можливо, її вже видалили.`;
  heading.textContent = 'Вправу не знайдено';
  crumb.textContent = 'Вправу не знайдено';
  document.title = buildPageTitle('Вправу не знайдено');
}

// Заповнення форми даними вправи й узгодження обов'язковості опису з її рівнем
function fillWithItem(item: Exercise): void {
  fillForm(form, item);
  updateDescriptionRequirement(readSelectedLevel(form), description);
  heading.textContent = `Редагування: ${item.title}`;
  crumb.textContent = `Редагування: ${item.title}`;
  document.title = buildPageTitle(`Редагування: ${item.title}`);
}

// exercises - каталог із сервісу для правил унікальності назви й коду
function startEditing(item: Exercise, exercises: readonly Exercise[]): void {
  // Вправа в тому вигляді, в якому вона є на сервері: з нею порівнюється форма.
  // Після збереження - об'єкт з відповіді, тож наступна різниця рахується від нього
  let original = item;
  fillWithItem(original);

  // currentId: правило унікальності не вважає дублікатом саму вправу, що редагується
  const getContext = (): ValidationContext => {
    const data = new FormData(form);
    return {
      items: exercises,
      currentId: item.id,
      today: toLocalIsoDate(new Date()),
      values: { sets: readText(data, 'sets'), difficulty: readText(data, 'difficulty') },
    };
  };

  const validation = createFormValidation({
    form,
    rules: EXERCISE_RULE_MAP,
    getContext,
    summary,
    dependents: EXERCISE_DEPENDENTS_MAP,
  });

  // Вправу, видалену іншим адміністратором, зберегти не можна: замість форми - повідомлення
  function handleFailure(error: unknown, prefix: string): void {
    console.error(error);
    if (error instanceof NotFoundError) {
      showNotFound(error.id);
      notFound.focus();
    } else {
      showStatus(formStatus, 'error', `${prefix} ${describeError(error).message}`);
    }
  }

  async function saveChanges(patch: ExercisePatch): Promise<void> {
    setPending(form, true);
    showStatus(formStatus, 'pending', 'Збереження...');
    try {
      original = await service.updateItem(original.id, patch);
      fillWithItem(original);
      showStatus(formStatus, 'success', 'Зміни збережено.');
    } catch (error) {
      handleFailure(error, 'Зміни не збережено.');
    } finally {
      setPending(form, false);
    }
    submitButton.focus(); // вимкнена кнопка втратила фокус; для схованої форми виклик нічого не робить
  }

  // Після видалення - каталог. replace: кнопка «Назад» не поверне на сторінку вправи, якої вже немає
  async function removeItem(): Promise<void> {
    deleteName.textContent = original.title;
    if (!(await askConfirmation(deleteDialog))) {
      return;
    }
    setPending(form, true);
    showStatus(formStatus, 'pending', 'Видалення...');
    try {
      await service.deleteItem(original.id);
      user.forget(original.id); // інакше лічильник рахував би вправу, якої вже немає
      showStatus(formStatus, 'success', 'Вправу видалено. Відкриваємо каталог...');
      window.location.replace(withNotice('index.html', 'deleted'));
    } catch (error) {
      handleFailure(error, 'Вправу не видалено.');
    } finally {
      setPending(form, false);
    }
    deleteButton.focus();
  }

  form.noValidate = true;

  form.addEventListener('input', validation.onInput);
  form.addEventListener('change', (event) => {
    if (isDifficultyRadio(event.target)) {
      updateDescriptionRequirement(readSelectedLevel(form), description);
    }
  });
  form.addEventListener('change', validation.onChange);
  form.addEventListener('focusout', validation.onFocusOut);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearStatus(formStatus);
    if (!validation.validateAll()) {
      return;
    }
    const parsed = formDataToItem(new FormData(form));
    if (!parsed.ok) {
      validation.showError(parsed.field, describeParseError(parsed.field));
      return;
    }
    const patch = diffItem(original, mergeDraft(original, parsed.item));
    if (isEmptyPatch(patch)) {
      showStatus(formStatus, 'info', 'Змін немає.');
      return;
    }
    void saveChanges(patch);
  });
  // Скидання повернуло б поля до атрибутів value, тобто до порожньої форми:
  // замість цього форма заповнюється даними вправи повторно
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    fillWithItem(original);
    validation.reset();
    clearStatus(formStatus);
  });
  summary.addEventListener('click', validation.onSummaryClick);
  description.openButton.addEventListener('click', () => {
    openDescription(description);
  });
  deleteButton.addEventListener('click', () => {
    void removeItem();
  });
}

// Параметр id читається як string | null і перевіряється в lookupItem
// Вправа й каталог не залежать одне від одного: запитуються паралельно. Обидва потрібні,
// тому Promise.all - відхилення будь-якого запиту означає, що редагувати не можна
async function openEditor(): Promise<void> {
  const rawId = readItemId(window.location.search);
  if (rawId === null || rawId === '') {
    showNotFound(rawId);
    return;
  }
  loadStatus.textContent = 'Завантаження вправи...';
  try {
    const [item, exercises] = await Promise.all([service.getItem(rawId), service.getItems()]);
    loadStatus.textContent = '';
    form.hidden = false;
    backLink.hidden = false;
    startEditing(item, exercises);
  } catch (error) {
    loadStatus.textContent = '';
    if (error instanceof NotFoundError) {
      showNotFound(error.id);
    } else {
      backLink.hidden = false;
      loadStatus.textContent = `Не вдалося завантажити вправу. ${describeError(error).message}`;
      intro.hidden = true;
      console.error(error);
    }
  }
}

void openEditor();
