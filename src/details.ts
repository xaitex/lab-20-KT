import type { LookupResult } from './collection.js';
import { requireElement } from './dom.js';
import {
  categoryLabel,
  formatDate,
  formatIntensity,
  formatNumber,
  formatRange,
  formatReps,
  levelLabel,
  pluralize,
  MINUTE_FORMS,
  REPETITION_FORMS,
  SET_FORMS,
} from './format.js';
import { buildImagePath, buildSrcset, SQUARE_WIDTHS, WIDE_WIDTHS } from './images.js';
import { setTransitionName } from './motion.js';
import { buildPageTitle, preventIndexing, PROJECT_NAME, updatePageMeta } from './page-meta.js';
import { setSafeHref } from './safe-url.js';
import { buildExerciseJsonLd, renderJsonLd } from './structured-data.js';
import type { Exercise, ProgramLevel } from './types/exercise.js';

// Той самий текст, що в <h1> розмітки: повертається на час повторного завантаження
const DEFAULT_HEADING = `Вправа з каталогу «${PROJECT_NAME}»`;

// ---------- Чисті функції ----------

export function describeMissing(rawId: string | null): string {
  if (rawId === null || rawId === '') {
    return 'В адресі сторінки не вказано ідентифікатор вправи. Оберіть вправу в каталозі.';
  }
  return `Вправи з ідентифікатором «${rawId}» немає в каталозі. Перевірте адресу або поверніться до каталогу.`;
}

// Параметр id адресного рядка: string | null, перевіряє його lookupItem
export function readItemId(search: string): string | null {
  return new URLSearchParams(search).get('id');
}

// ---------- Функції роботи з DOM: усе потрібне отримують через параметри ----------

// label - підпис значення на вузькому екрані, де рядок таблиці стає окремим блоком (CSS attr())
function createCell(className: string, label: string, child: Node): HTMLTableCellElement {
  const cell = document.createElement('td');
  cell.dataset.label = label;
  if (className !== '') {
    cell.className = className;
  }
  cell.append(child);
  return cell;
}

function createData(value: number, text: string): HTMLDataElement {
  const data = document.createElement('data');
  data.value = String(value);
  data.textContent = text;
  return data;
}

// Рядок таблиці програми з одного елемента вкладеного масиву programLevels
export function createProgramRow(level: ProgramLevel): HTMLTableRowElement {
  const row = document.createElement('tr');

  const header = document.createElement('th');
  header.scope = 'row';
  header.textContent = level.level;

  const rest = document.createElement('time');
  rest.dateTime = `PT${String(level.restMinutes)}M`;
  rest.textContent = `${formatNumber(level.restMinutes)} ${pluralize(level.restMinutes, MINUTE_FORMS)}`;

  row.append(
    header,
    createCell(
      'data-table__num',
      'Робочі підходи',
      createData(level.sets, `${formatNumber(level.sets)} ${pluralize(level.sets, SET_FORMS)}`),
    ),
    createCell(
      'data-table__num',
      'Повторення в підході',
      createData(level.repsTo, formatRange(level.repsFrom, level.repsTo, REPETITION_FORMS)),
    ),
    createCell(
      'data-table__num',
      'Інтенсивність (% від 1RM)',
      createData(level.intensityTo, formatIntensity(level.intensityFrom, level.intensityTo)),
    ),
    createCell('', 'Відпочинок', rest),
  );
  return row;
}

export function renderDetails(
  container: HTMLElement,
  item: Exercise,
  template: HTMLTemplateElement,
): void {
  const fragment = document.importNode(template.content, true);
  // Поле характеристик за атрибутом data-field з очікуваним типом елемента
  const field = <T extends Element>(name: string, type: new () => T): T =>
    requireElement(`[data-field="${name}"]`, type, fragment);

  const description = requireElement('.details__description', HTMLElement, fragment);
  // Вправа, додана з форми, ще не має розділу біомеханіки: показується опис техніки
  const paragraphs =
    item.biomechanics.length > 0 ? item.biomechanics : [item.description ?? 'Опису ще немає.'];
  for (const text of paragraphs) {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    description.append(paragraph);
  }

  // Мистецьке кадрування: від 40rem - повний кадр 3 : 2, вужче - крупний план 1 : 1.
  // Умови media й sizes - у розмітці шаблону; переліки файлів - до src, як і в картці
  requireElement('.hero source[media]', HTMLSourceElement, fragment).srcset = buildSrcset(
    `${item.image}-wide`,
    WIDE_WIDTHS,
  );
  requireElement('.hero source:not([media])', HTMLSourceElement, fragment).srcset = buildSrcset(
    `${item.image}-square`,
    SQUARE_WIDTHS,
  );
  const image = requireElement('.hero img', HTMLImageElement, fragment);
  image.src = buildImagePath(`${item.image}-square`, 640);
  image.alt = item.imageAlt;
  setTransitionName(image, item.id); // те саме ім'я, що й у картки (card.ts)
  requireElement('.hero figcaption', HTMLElement, fragment).textContent = item.imageCaption;

  field('code', HTMLElement).textContent = item.code;
  field('category', HTMLElement).textContent =
    item.muscles === ''
      ? categoryLabel(item.category)
      : `${categoryLabel(item.category)} (${item.muscles})`;
  field('difficulty', HTMLElement).textContent = levelLabel(item.difficulty);

  const reps = field('reps', HTMLDataElement);
  reps.value = String(item.reps);
  reps.textContent = `${formatReps(item.reps, item.sets)} за тренування`;

  const date = field('addedAt', HTMLTimeElement);
  date.dateTime = item.addedAt;
  date.textContent = formatDate(item.addedAt);

  const base = field('isBase', HTMLDataElement);
  base.value = String(item.isBase);
  base.textContent = item.isBase
    ? 'Базова змагальна вправа (входить у триборство)'
    : 'Допоміжна силова вправа';

  field('available', HTMLElement).textContent = item.available
    ? 'Доступна в програмі'
    : 'Тимчасово недоступна';
  field('equipment', HTMLElement).textContent =
    item.equipment === '' ? 'Не вказано' : item.equipment;

  if (item.programLevels.length > 0) {
    requireElement('.data-table__caption', HTMLTableCaptionElement, fragment).textContent =
      `Параметри виконання вправи «${item.title}» за рівнями підготовки атлета`;
    requireElement('.data-table tbody', HTMLTableSectionElement, fragment).append(
      ...item.programLevels.map(createProgramRow),
    );
  } else {
    const message = document.createElement('p');
    message.textContent = 'Програму за рівнями для цієї вправи ще не складено.';
    requireElement('.table-scroll', HTMLDivElement, fragment).replaceWith(message);
  }

  container.replaceChildren(fragment);
}

export function renderNotFound(
  container: HTMLElement,
  template: HTMLTemplateElement,
  rawId: string | null,
): void {
  const fragment = document.importNode(template.content, true);
  requireElement('.details__message', HTMLParagraphElement, fragment).textContent =
    describeMissing(rawId);
  container.replaceChildren(fragment);
}

// Останній пункт хлібних крихт - назва вправи; пункт категорії видно лише для знайденої вправи
// і веде на каталог, відібраний за цією групою м'язів
export function renderBreadcrumbs(
  current: HTMLElement,
  category: HTMLElement,
  item: Exercise | null,
): void {
  if (item === null) {
    current.textContent = 'Позицію не знайдено';
    category.hidden = true;
    return;
  }
  current.textContent = item.title;
  const link = requireElement('a', HTMLAnchorElement, category);
  link.textContent = categoryLabel(item.category);
  setSafeHref(link, `index.html?${new URLSearchParams({ category: item.category })}`);
  category.hidden = false;
}

// Елементи сторінки деталей, які знаходить точка входу
export interface DetailsPage {
  heading: HTMLHeadingElement; // єдиний h1 сторінки, є в розмітці від початку
  lead: HTMLElement;
  status: HTMLElement;
  container: HTMLElement;
  detailsTemplate: HTMLTemplateElement;
  notFoundTemplate: HTMLTemplateElement;
  crumbCurrent: HTMLElement;
  crumbCategory: HTMLElement;
  marks: HTMLElement; // розділ «Мої позначки»
  feedback: HTMLElement;
  feedbackId: HTMLInputElement;
  backBottom: HTMLElement;
}

// Рендер за результатом lookupItem. switch за полем status звужує тип:
// поле item доступне лише в гілці 'found', у гілці 'not-found' компілятор його не дасть
export function renderDetailsPage(result: LookupResult, page: DetailsPage): void {
  switch (result.status) {
    case 'found': {
      const { item } = result;
      renderBreadcrumbs(page.crumbCurrent, page.crumbCategory, item);
      page.heading.textContent = item.title;
      page.lead.hidden = false;
      renderDetails(page.container, item, page.detailsTemplate);
      updatePageMeta(item);
      renderJsonLd(buildExerciseJsonLd(item));
      page.feedbackId.value = item.id;
      page.marks.hidden = false;
      page.feedback.hidden = false;
      page.backBottom.hidden = false; // після повтору зі стану помилки посилання повертається
      break;
    }
    case 'not-found':
      renderBreadcrumbs(page.crumbCurrent, page.crumbCategory, null);
      page.heading.textContent = 'Позицію не знайдено';
      page.lead.hidden = true;
      renderNotFound(page.container, page.notFoundTemplate, result.id);
      document.title = buildPageTitle('Позицію не знайдено');
      preventIndexing();
      page.marks.hidden = true;
      page.feedback.hidden = true;
      page.backBottom.hidden = true; // у повідомленні вже є посилання на каталог
      break;
    default: {
      const unreachable: never = result;
      throw new Error(`Невідомий результат пошуку ${String(unreachable)}`);
    }
  }
}

// ---------- Стани завантаження (ЛР13) ----------

// Поки дані завантажуються, позначки й форма відгуку сховані: ідентифікатор вправи ще невідомий
export function showDetailsLoading(page: DetailsPage): void {
  page.heading.textContent = DEFAULT_HEADING;
  page.lead.hidden = false;
  page.status.textContent = 'Завантаження вправи...';
  page.container.setAttribute('aria-busy', 'true');
  page.marks.hidden = true;
  page.feedback.hidden = true;
  page.backBottom.hidden = true;
}

export function finishDetailsLoading(page: DetailsPage): void {
  page.status.textContent = '';
  page.container.removeAttribute('aria-busy');
}

// Збій сервісу (не «не знайдено»): заголовок, хлібні крихти й назва вкладки.
// Повідомлення й кнопку повтору показує блок помилки (details-view.ts), подробиці - у консолі
export function renderDetailsFailure(page: DetailsPage): void {
  page.heading.textContent = 'Не вдалося завантажити вправу';
  page.lead.hidden = true;
  page.container.replaceChildren();
  page.crumbCurrent.textContent = 'Помилка';
  page.backBottom.hidden = true; // посилання на каталог є в блоці помилки
  page.crumbCategory.hidden = true;
  document.title = buildPageTitle('Помилка завантаження');
  page.marks.hidden = true;
  page.feedback.hidden = true;
}
