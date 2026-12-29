// Точка входу сторінки деталей: створює сервіс, знаходить елементи, читає параметр id
// і викликає завантаження й рендер з інших модулів.
import { handleCatalogClick } from './actions.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { readItemId } from './details.js';
import type { DetailsPage } from './details.js';
import { loadDetails } from './details-loader.js';
import type { SectionView } from './details-sections.js';
import { renderDetailsState } from './details-view.js';
import type { DetailsView } from './details-view.js';
import { describeError } from './load-state.js';
import { requireElement } from './dom.js';
import { NotFoundError } from './errors.js';
import { checkField, isErrorShown } from './form-validation.js';
import { parseOptionalNumber } from './form-values.js';
import { formatRecord } from './format.js';
import { initHeader } from './header.js';
import { updateWithTransition } from './motion.js';
import { showNotice } from './notice.js';
import { createPreview, rememberImage } from './shared-image.js';
import { isRecordReps } from './storage.js';
import { renderCardMarks, renderItemMarks } from './user-marks.js';
import type { MarksView } from './user-marks.js';

// Дозвіл на перехід між сторінками (@view-transition у main.css) браузер перевіряє перед першим кадром.
// Коли таблиця стилів прийшла не з кешу, вона до цієї миті завантажена, але ще не застосована,
// і Chrome відхиляє перехід. Читання обчисленого стилю змушує застосувати її зараз
getComputedStyle(document.documentElement).getPropertyValue('view-transition-name');

const service = createService(
  readDataSource(new URL(window.location.href)),
  window.location.search,
);

const page: DetailsPage = {
  heading: requireElement('#details-title', HTMLHeadingElement),
  lead: requireElement('.details__lead', HTMLParagraphElement),
  status: requireElement('#details-status', HTMLParagraphElement),
  container: requireElement('#details-content', HTMLDivElement),
  detailsTemplate: requireElement('#details-template', HTMLTemplateElement),
  notFoundTemplate: requireElement('#not-found-template', HTMLTemplateElement),
  crumbCurrent: requireElement('#bc-current', HTMLLIElement),
  crumbCategory: requireElement('#bc-category', HTMLLIElement),
  marks: requireElement('#my-marks', HTMLElement),
  feedback: requireElement('#feedback', HTMLElement),
  feedbackId: requireElement('#feedback-exercise-id', HTMLInputElement),
  backBottom: requireElement('#back-bottom', HTMLParagraphElement),
};
const commentsView: SectionView = {
  section: requireElement('#comments', HTMLElement),
  status: requireElement('#comments-status', HTMLParagraphElement),
  list: requireElement('#comments-list', HTMLUListElement),
};
const relatedView: SectionView = {
  section: requireElement('#related', HTMLElement),
  status: requireElement('#related-status', HTMLParagraphElement),
  list: requireElement('#related-list', HTMLUListElement),
};
const cardTemplate = requireElement('#card-template', HTMLTemplateElement);

const view: DetailsView = {
  page,
  comments: commentsView,
  related: relatedView,
  cardTemplate,
  errorBox: requireElement('#details-error', HTMLDivElement),
  errorText: requireElement('#details-error-text', HTMLParagraphElement),
  retryButton: requireElement('#details-retry', HTMLButtonElement),
};

// ---------- Вибране й особистий рекорд (ЛР19) ----------

const user = initHeader();
const recordForm = requireElement('#record-form', HTMLFormElement);
const recordStatus = requireElement('#record-status', HTMLParagraphElement);
const marks: MarksView = {
  favoriteButton: requireElement('#favorite-button', HTMLButtonElement),
  input: requireElement('#record-input', HTMLInputElement, recordForm),
  removeButton: requireElement('#record-remove', HTMLButtonElement, recordForm),
};
// Вправа на сторінці; null - її ще не завантажено, і розділ з позначками схований
let itemId: string | null = null;

function showMarks(): void {
  renderCardMarks(relatedView.list, user);
  if (itemId !== null) {
    renderItemMarks(marks, itemId, user);
  }
}

// Правил, крім атрибутів required, min і step, поле рекорду не має
function checkRecord(): boolean {
  return checkField(marks.input, new Map(), null) === '';
}

function saveRecord(reps: number | null): void {
  if (itemId !== null) {
    const saved = user.setRecord(itemId, reps);
    const message = reps === null ? 'Рекорд вилучено.' : `${formatRecord(reps)}. Збережено.`;
    recordStatus.textContent = saved ? message : ''; // про невдачу повідомляє шапка
  }
}

marks.favoriteButton.addEventListener('click', () => {
  if (itemId !== null) {
    user.toggleFavorite(itemId);
  }
});
recordForm.noValidate = true;
recordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const reps = parseOptionalNumber(marks.input.value);
  if (checkRecord() && isRecordReps(reps)) {
    saveRecord(reps);
  } else {
    recordStatus.textContent = '';
    marks.input.focus();
  }
});
recordForm.addEventListener('input', () => {
  if (isErrorShown(marks.input)) {
    checkRecord();
  }
});
// Кнопка вилучення зникає, тож фокус переходить у поле
marks.removeButton.addEventListener('click', () => {
  saveRecord(null);
  checkField(marks.input, new Map(), null);
  marks.input.focus();
});
user.subscribe(showMarks);

// ---------- Завантаження ----------

// Помилки обробляються всередині: NotFoundError - стан «не знайдено» без повтору,
// решта - повідомлення з describeError і, для тимчасових збоїв, кнопка повтору.
// loadDetails не змінювався: повтор і тайм-аут кожної спроби додає сервіс (withRetry)
async function openDetails(): Promise<void> {
  const rawId = readItemId(window.location.search);
  if (rawId === null || rawId === '') {
    renderDetailsState(view, { status: 'not-found', id: rawId });
    return;
  }
  renderDetailsState(view, { status: 'loading' });
  const preview = createPreview(rawId);
  if (preview !== null) {
    page.container.append(preview);
  }
  try {
    const data = await loadDetails(service, rawId);
    const update = (): void => {
      renderDetailsState(view, { status: 'success', data });
      itemId = data.item.id;
      showMarks();
    };
    if (preview === null) {
      update();
    } else {
      // Спершу зображення долітає з картки, потім переміщується на своє місце в розділі характеристик:
      // новий перехід обірвав би попередній
      await document.activeViewTransition?.finished;
      await updateWithTransition(update);
    }
  } catch (error) {
    if (error instanceof NotFoundError) {
      renderDetailsState(view, { status: 'not-found', id: error.id });
    } else {
      console.error(error);
      renderDetailsState(view, { status: 'error', ...describeError(error) });
    }
  }
}

// Кнопка повтору зникає разом із блоком помилки, і фокус губився б на body:
// після завантаження він переходить на заголовок сторінки
async function retryLoading(): Promise<void> {
  await openDetails();
  page.heading.focus();
}

view.retryButton.addEventListener('click', () => {
  void retryLoading();
});

relatedView.list.addEventListener('click', (event) => {
  const result = handleCatalogClick(event, relatedView.list);
  const id = result?.card.dataset.id;
  if (result?.action === 'favorite' && id !== undefined) {
    user.toggleFavorite(id);
  }
});

// Зі схожої вправи теж переходять на сторінку деталей
window.addEventListener('pageswap', rememberImage);
showNotice(requireElement('#notice', HTMLParagraphElement));
void openDetails();
