// Клієнт REST API (json-server): побудова адрес, запит, перевірка відповіді, розбір JSON
import { buildCatalogParams } from './catalog-query.js';
import { normalize } from './collection.js';
import { HttpError, isAbortError, NetworkError, NotFoundError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { isComment, isExercise, parseList, parseOne, parsePage } from './parse.js';
import { PER_PAGE } from './types/catalog-query.js';
import { LEVELS } from './types/exercise.js';
import type { ExercisePatch } from './types/exercise-patch.js';

// Адреса запиту будується об'єктом URL: параметри кодуються автоматично,
// зокрема кирилиця, лапки й фігурні дужки JSON у параметрі _where
export function buildUrl(baseUrl: string, path: string, params: Record<string, string> = {}): URL {
  const url = new URL(path, baseUrl);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  return url;
}

// Серверний пошук за тими самими полями, що й пошук ЛР9: назва або опис техніки.
// Умову «або» json-server приймає лише в параметрі _where; порожній запит параметрів не додає
export function buildSearchParams(query: string): Record<string, string> {
  const needle = normalize(query);
  if (needle === '') {
    return {};
  }
  const where = {
    or: [{ title: { contains: needle } }, { description: { contains: needle } }],
  };
  return { _where: JSON.stringify(where) };
}

// ---------- Запит і клієнт ----------

export type FetchFn = typeof fetch;
export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

// Налаштування запиту. Тіло - рядок JSON; Content-Type додається лише разом з тілом.
// Цей заголовок і методи PATCH та DELETE змушують браузер спершу надіслати попередній запит OPTIONS
export function createRequestInit(
  method: HttpMethod,
  body: unknown,
  signal?: AbortSignal,
): RequestInit {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body === undefined) {
    return { method, headers, signal };
  }
  headers['Content-Type'] = 'application/json';
  return { method, headers, body: JSON.stringify(body), signal };
}

// Три види невдачі перетворюються на помилки застосунку:
// немає відповіді - NetworkError (вихідна помилка в cause), код поза 200-299 - HttpError.
// Скасування й тайм-аут не загортаються: сторінки розпізнають їх за isAbortError/isTimeoutError
export async function requestText(fetchFn: FetchFn, url: URL, init: RequestInit): Promise<string> {
  let response: Response;
  try {
    response = await fetchFn(url, init);
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new NetworkError({ cause: error });
  }
  if (!response.ok) {
    throw new HttpError(response.status, url.pathname);
  }
  // text(), а не json(): результат json() має тип any і пройшов би без перевірки
  return response.text();
}

// Числовий ранг рівня для сортування на сервері (SORT_PARAMS у catalog-query.ts). Це подробиця
// зберігання, а не поле моделі: клієнт дописує його щоразу, коли надсилає рівень складності
function withRank(fields: ExercisePatch): ExercisePatch & { difficultyRank?: number } {
  return fields.difficulty === undefined
    ? fields
    : { ...fields, difficultyRank: LEVELS.indexOf(fields.difficulty) };
}

// Клієнт реалізує той самий інтерфейс, що й імітація. fetch передається параметром:
// у перевірках замість мережі підставляється функція з підготовленими відповідями
export function createHttpService(baseUrl: string, fetchFn: FetchFn = fetch): ExerciseService {
  async function getList<T>(
    path: string,
    params: Record<string, string>,
    isItem: (value: unknown) => value is T,
    signal?: AbortSignal,
  ): Promise<T[]> {
    const text = await requestText(
      fetchFn,
      buildUrl(baseUrl, path, params),
      createRequestInit('GET', undefined, signal),
    );
    return parseList(text, isItem);
  }

  // Запит до однієї вправи. 404 для GET, PATCH і DELETE означає «такої вправи немає» (або її вже
  // видалили) - NotFoundError. Ідентифікатор - сегмент шляху: encodeURIComponent, бо URL не знає,
  // де він закінчується
  async function requestExercise(
    id: string,
    init: RequestInit,
    params: Record<string, string> = {},
  ): Promise<string> {
    try {
      return await requestText(
        fetchFn,
        buildUrl(baseUrl, `exercises/${encodeURIComponent(id)}`, params),
        init,
      );
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) {
        throw new NotFoundError(id);
      }
      throw error;
    }
  }

  return {
    getItems(signal) {
      return getList('exercises', {}, isExercise, signal);
    },

    async getItem(id, signal) {
      return parseOne(
        await requestExercise(id, createRequestInit('GET', undefined, signal)),
        isExercise,
      );
    },

    getItemsByCategory(category, signal) {
      return getList('exercises', { category }, isExercise, signal);
    },

    // Варіант 8: та сама група м'язів, інший рівень складності, без самої вправи - відбір на сервері
    getRelatedItems(item, signal) {
      const params = {
        category: item.category,
        'difficulty:ne': item.difficulty,
        'id:ne': item.id,
      };
      return getList('exercises', params, isExercise, signal);
    },

    searchItems(query, signal) {
      return getList('exercises', buildSearchParams(query), isExercise, signal);
    },

    getComments(itemId, signal) {
      return getList('comments', { exerciseId: itemId }, isComment, signal);
    },

    async getPage(query, signal) {
      const url = buildUrl(baseUrl, 'exercises', buildCatalogParams(query, PER_PAGE));
      return parsePage(
        await requestText(fetchFn, url, createRequestInit('GET', undefined, signal)),
        isExercise,
      );
    },

    async createItem(item, signal) {
      const url = buildUrl(baseUrl, 'exercises');
      return parseOne(
        await requestText(fetchFn, url, createRequestInit('POST', withRank(item), signal)),
        isExercise,
      );
    },

    async updateItem(id, patch, signal) {
      return parseOne(
        await requestExercise(id, createRequestInit('PATCH', withRank(patch), signal)),
        isExercise,
      );
    },

    // _dependent: без нього json-server лишив би коментарі до вправи з exerciseId: null
    async deleteItem(id, signal) {
      await requestExercise(id, createRequestInit('DELETE', undefined, signal), {
        _dependent: 'comments',
      });
    },
  };
}
