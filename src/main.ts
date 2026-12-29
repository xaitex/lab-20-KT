// Точка входу каталогу: знаходить елементи, зберігає стан, реєструє обробники й викликає
// завантаження та відображення з інших модулів. Пошук, фільтри, сортування й поділ на сторінки
// виконує сервер (ЛР15): кожна зміна стану - новий запит getPage
import { requireElement } from './dom.js';
import { describeEmptyResult } from './catalog.js';
import { handleCatalogClick } from './actions.js';
import { initHeader } from './header.js';
import { calculateStats, countByCategory, countByDifficulty } from './collection.js';
import { renderStats } from './stats.js';
import { readCatalogQuery, writeCatalogQuery } from './catalog-query.js';
import { fillFilterForm, readQueryFromForm } from './filter-form.js';
import { readLinkTarget, renderPagination } from './pagination-view.js';
import { debounce } from './debounce.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { loadCatalog } from './catalog-loader.js';
import { renderCatalogState } from './catalog-view.js';
import type { CatalogContext, CatalogView } from './catalog-view.js';
import type { LoadState } from './load-state.js';
import { createLatestRequest } from './latest-request.js';
import { updateWithTransition } from './motion.js';
import { showNotice } from './notice.js';
import { rememberImage } from './shared-image.js';
import { renderCardMarks } from './user-marks.js';
import { DEFAULT_QUERY } from './types/catalog-query.js';
import type { CatalogQuery, Page } from './types/catalog-query.js';
import type { Exercise } from './types/exercise.js';

const SEARCH_DELAY_MS = 250;

const heading = requireElement('#catalog-title', HTMLHeadingElement);
const list = requireElement('#catalog-list', HTMLUListElement);
const pagination = requireElement('#pagination', HTMLElement);
const template = requireElement('#card-template', HTMLTemplateElement);
const statsPanel = requireElement('#stats-section', HTMLElement);
const form = requireElement('#catalog-filter-form', HTMLFormElement);
const status = requireElement('#catalog-status', HTMLParagraphElement);
const searchInput = requireElement('#search-input', HTMLInputElement, form);
const view: CatalogView = {
  list,
  status,
  template,
  emptyBox: requireElement('#catalog-empty', HTMLDivElement),
  emptyText: requireElement('#catalog-empty-text', HTMLParagraphElement),
  errorBox: requireElement('#catalog-error', HTMLDivElement),
  errorText: requireElement('#catalog-error-text', HTMLParagraphElement),
  retryButton: requireElement('#catalog-retry', HTMLButtonElement),
};
const service = createService(
  readDataSource(new URL(window.location.href)),
  window.location.search,
);
// Кожен новий запит каталогу скасовує попередній: відповідь на застарілий стан
// не перезапише актуальний результат (стан гонитви)
const nextSignal = createLatestRequest();

// Початковий стан - з адреси: будь-який стан каталогу можна відкрити за посиланням
let state: CatalogQuery = readCatalogQuery(new URLSearchParams(window.location.search));
// Вибране й рекорди зберігаються поза DOM: картки перебудовуються після кожної зміни стану
const user = initHeader();

// ---------- Адреса ----------

function buildAddress(query: CatalogQuery): string {
  const url = new URL(window.location.href);
  url.search = writeCatalogQuery(query, url.searchParams);
  return url.href;
}

// push - новий крок історії (сторінка, фільтр, сортування, скидання), replace - заміна поточного
// (набір тексту, виправлення адреси). Та сама адреса нового кроку не створює
function writeAddress(mode: 'push' | 'replace'): void {
  const href = buildAddress(state);
  if (href === window.location.href) {
    return;
  }
  if (mode === 'push') {
    window.history.pushState(null, '', href);
  } else {
    window.history.replaceState(null, '', href);
  }
}

// ---------- Завантаження й відображення ----------

function renderItems({ data, total }: Pick<Page<Exercise>, 'data' | 'total'>): void {
  renderCardMarks(list, user);
  renderStats(
    statsPanel,
    total,
    calculateStats(data),
    countByCategory(data),
    countByDifficulty(data),
  );
}

// Уже отриманий результат: лише зміни DOM, без очікувань, тому функція придатна для View Transition
function renderResult(result: LoadState<Page<Exercise>>, context: CatalogContext): void {
  renderCatalogState(view, result, context);
  if (result.status === 'success') {
    renderItems(result.data);
    renderPagination(pagination, result.data, (number) => buildAddress({ ...state, page: number }));
  } else {
    pagination.hidden = true;
    if (result.status === 'empty') {
      renderItems({ data: [], total: 0 });
    }
  }
}

// Помилки обробляє loadCatalog, тож у обробниках подій виклик позначено void.
// Стан завантаження показується одразу, а перехід починається, коли дані вже є.
// Перше відкриття сторінки - без переходу: картки з'являються на місці скелетних своєю анімацією
async function load({ focusHeading = false, firstLoad = false } = {}): Promise<void> {
  const signal = nextSignal();
  const context = { query: state.query, emptyMessage: describeEmptyResult(state) };
  renderCatalogState(view, { status: 'loading' }, context);
  const result = await loadCatalog(service, state, signal);
  if (result === null) {
    return;
  }
  if (result.status === 'success' && result.data.page !== state.page) {
    // номер був за межами: сервер віддав іншу сторінку, і адреса має показувати саме її
    state = { ...state, page: result.data.page };
    writeAddress('replace');
  }
  const update = (): void => {
    // Браузер викликає функцію не одразу, а після знімка сторінки: за цей час міг початися новий запит
    if (signal.aborted) {
      return;
    }
    renderResult(result, context);
    if (focusHeading) {
      heading.focus(); // тут, а не після переходу: фокус не чекає кінця анімації
    }
  };
  if (firstLoad) {
    update();
  } else {
    await updateWithTransition(update);
  }
}

function navigate(
  next: CatalogQuery,
  mode: 'push' | 'replace',
  options?: { focusHeading: boolean },
): void {
  state = next;
  writeAddress(mode);
  void load(options);
}

// ---------- Форма фільтрів ----------

// Якщо умови відбору не змінилися, запиту немає. Це захищає і від відкладеного виклику пошуку,
// що спрацював уже після кнопки «Назад»: він не поверне каталог на першу сторінку
function applyForm(mode: 'push' | 'replace'): void {
  const next = readQueryFromForm(new FormData(form));
  if (writeCatalogQuery(next) !== writeCatalogQuery({ ...state, page: next.page })) {
    navigate(next, mode);
  }
}

// replaceState під час набору: інакше кожна пауза стала б окремим кроком кнопки «Назад»
const applySearch = debounce(() => {
  applyForm('replace');
}, SEARCH_DELAY_MS);

// Поле пошуку: ціль події звужується до HTMLInputElement перед зверненням до name
function isSearchField(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.name === 'q';
}

// Усі події форми спливають, тож обробники стоять на самій формі
form.addEventListener('input', (event) => {
  if (isSearchField(event.target)) {
    applySearch();
  }
});

// change поля пошуку (після втрати фокуса) не обробляється: його вже обробив input
form.addEventListener('change', (event) => {
  if (!isSearchField(event.target)) {
    applyForm('push');
  }
});

// Enter у полі пошуку надсилає форму: без preventDefault сторінка перезавантажилася б
form.addEventListener('submit', (event) => {
  event.preventDefault();
  applyForm('replace');
});

// reset спрацьовує до того, як поля повернуться до початкових значень,
// тому стан береться з DEFAULT_QUERY, а не зчитується з форми
form.addEventListener('reset', () => {
  // кнопка «Скинути фільтри» в порожньому стані зникне під час рендеру:
  // фокус переходить у поле пошуку, а не губиться на body
  const focusWasInEmptyBox = view.emptyBox.contains(document.activeElement);
  navigate({ ...DEFAULT_QUERY }, 'push');
  if (focusWasInEmptyBox) {
    searchInput.focus();
  }
});

// ---------- Сторінки, історія, повтор, вибране ----------

// Після переходу фокус - на заголовку каталогу: інакше користувач клавіатури лишився б
// унизу й не дізнався, що вміст змінився
pagination.addEventListener('click', (event) => {
  const page = readLinkTarget(event);
  if (page !== null) {
    event.preventDefault();
    navigate({ ...state, page }, 'push', { focusHeading: true });
  }
});

// «Назад» і «Вперед»: стан - з адреси, історія не змінюється (новий запис знищив би кроки «Вперед»).
// Подія виникає і після переходу до якоря (#stats-section): тоді стан той самий, запит не потрібен
window.addEventListener('popstate', () => {
  const next = readCatalogQuery(new URLSearchParams(window.location.search));
  if (writeCatalogQuery(next) === writeCatalogQuery(state)) {
    return;
  }
  state = next;
  fillFilterForm(form, state);
  void load();
});

// «Спробувати ще раз» повторює запит із поточним станом. Кнопка зникає разом із блоком помилки,
// тому фокус після відповіді - на заголовку каталогу, як і після переходу сторінкою
view.retryButton.addEventListener('click', () => {
  void load({ focusHeading: true });
});

list.addEventListener('click', (event) => {
  const result = handleCatalogClick(event, list);
  const id = result?.card.dataset.id;
  if (result?.action === 'favorite' && id !== undefined) {
    user.toggleFavorite(id);
  }
});
user.subscribe(() => {
  renderCardMarks(list, user);
});

window.addEventListener('pageswap', rememberImage);
showNotice(requireElement('#notice', HTMLParagraphElement));
fillFilterForm(form, state);
writeAddress('replace'); // некоректні параметри з адреси прибираються
void load({ firstLoad: true });
