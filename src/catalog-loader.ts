// Завантаження каталогу з сервісу. Модуль не знає, звідки сервіс бере дані:
// з ЛР14 це клієнт REST API з повтором і тайм-аутом кожної спроби або імітація
import type { ExerciseService } from './exercise-service.js';
import { toErrorState, toPageState } from './load-state.js';
import type { LoadState } from './load-state.js';
import type { CatalogQuery, Page } from './types/catalog-query.js';
import type { Exercise } from './types/exercise.js';

// Сторінка каталогу за станом: 'success', 'empty' або 'error'. null - запит скасовано новим
// запитом: показувати нічого не треба. Помилки обробляються тут, тож виклик
// у обробнику події можна позначити void без ризику необробленого відхилення
export async function loadCatalog(
  service: ExerciseService,
  query: CatalogQuery,
  signal: AbortSignal,
): Promise<LoadState<Page<Exercise>> | null> {
  try {
    return toPageState(await service.getPage(query, signal));
  } catch (error) {
    if (signal.aborted) {
      return null;
    }
    console.error(error);
    return toErrorState(error);
  }
}
