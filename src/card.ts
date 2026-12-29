import { requireElement } from './dom.js';
import { buildDetailsUrl, categoryLabel, formatDate, formatReps, levelLabel } from './format.js';
import { buildImagePath, buildSrcset, CARD_SIZES, IMAGE_WIDTHS } from './images.js';
import { setTransitionName } from './motion.js';
import { setSafeHref } from './safe-url.js';
import type { Exercise } from './types/exercise.js';

// Картки з'являються одна за одною (--stagger-step у main.css). Далі восьмої затримка не росте:
// двадцята картка не повинна чекати майже секунду
const MAX_STAGGER_INDEX = 8;

// Створює елемент картки з об'єкта даних за шаблоном і повертає його, нікуди не вставляючи.
// importNode, на відміну від cloneNode, узагальнений: результат має тип DocumentFragment, а не Node.
// Типи елементів шаблону зафіксовано викликами requireElement: якщо в розмітці <data> замінити
// на <span>, помилка з назвою селектора виникне під час першого рендеру.
// Дані виводяться лише через textContent і властивості; атрибути й dataset - рядки, тож
// числа й логічні значення перетворюються явно.
// index - місце картки в списку, від нього залежить затримка появи.
// inFirstRow - картку видно без прокручування: її зображення завантажується одразу
// й з високим пріоритетом, решта (і всі схожі вправи) - ліниво
export function createCard(
  item: Exercise,
  template: HTMLTemplateElement,
  index: number,
  inFirstRow = false,
): HTMLLIElement {
  const fragment = document.importNode(template.content, true);
  const listItem = requireElement('.catalog__item', HTMLLIElement, fragment);
  const card = requireElement('.card', HTMLElement, listItem);
  const detailsUrl = buildDetailsUrl(item.id);

  listItem.style.setProperty('--index', String(Math.min(index, MAX_STAGGER_INDEX)));
  card.id = `exercise-${item.id}`;
  card.dataset.id = item.id;
  card.dataset.available = String(item.available);

  const link = requireElement('.card__link', HTMLAnchorElement, card);
  link.textContent = item.title;
  setSafeHref(link, detailsUrl);

  const image = requireElement('.card__image', HTMLImageElement, card);
  // srcset і sizes - до src: інакше браузер почав би завантажувати запасний файл, не знаючи переліку.
  // width і height задають пропорції 4 : 3, тож місце зарезервовано до завантаження
  image.loading = inFirstRow ? 'eager' : 'lazy';
  image.fetchPriority = inFirstRow ? 'high' : 'auto';
  image.width = 640;
  image.height = 480;
  image.sizes = CARD_SIZES;
  image.srcset = buildSrcset(item.image, IMAGE_WIDTHS);
  image.src = buildImagePath(item.image, 640);
  image.alt = item.imageAlt;
  setTransitionName(image, item.id);

  const category = requireElement('.card__category', HTMLParagraphElement, card);
  category.dataset.category = item.category;
  requireElement('.card__value', HTMLSpanElement, category).textContent = categoryLabel(
    item.category,
  );

  const type = requireElement('.card__type data', HTMLDataElement, card);
  type.value = String(item.isBase);
  type.textContent = item.isBase ? 'Базова змагальна вправа' : 'Допоміжна силова вправа';

  requireElement('.card__status', HTMLParagraphElement, card).textContent = item.available
    ? 'Доступна в програмі'
    : 'Тимчасово недоступна';

  // Опис схований атрибутом hidden; aria-controls пов'язує кнопку з ним через унікальний id
  const description = requireElement('.card__desc', HTMLParagraphElement, card);
  description.id = `description-${item.id}`;
  requireElement('.card__value', HTMLSpanElement, description).textContent = item.description ?? '';
  requireElement('[data-action="toggle-description"]', HTMLButtonElement, card).setAttribute(
    'aria-controls',
    description.id,
  );

  const date = requireElement('.card__date time', HTMLTimeElement, card);
  date.dateTime = item.addedAt;
  date.textContent = formatDate(item.addedAt);

  const reps = requireElement('.card__reps data', HTMLDataElement, card);
  reps.value = String(item.reps);
  reps.textContent = formatReps(item.reps, item.sets);

  const level = requireElement('.card__level', HTMLParagraphElement, card);
  level.classList.add(`card__level--${item.difficulty}`);
  requireElement('.card__value', HTMLSpanElement, level).textContent = levelLabel(item.difficulty);

  for (const hint of card.querySelectorAll('.card__sr-title')) {
    hint.textContent = item.title;
  }
  setSafeHref(requireElement('.card__details', HTMLAnchorElement, card), detailsUrl);

  return listItem;
}
