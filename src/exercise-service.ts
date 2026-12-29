// Сервіс даних каталогу. Сторінки знають лише цей інтерфейс, а не джерело даних:
// його реалізують імітація сервера (mock-service.ts, ЛР13) і клієнт REST API на fetch (http-service.ts, ЛР14).
// Кожен метод приймає необов'язковий сигнал скасування, як fetch
import type { CatalogQuery, Page } from './types/catalog-query.js';
import type { ExerciseComment } from './types/comment.js';
import type { Exercise, MuscleGroup, NewExercise } from './types/exercise.js';
import type { ExercisePatch } from './types/exercise-patch.js';

export interface ExerciseService {
  getItems(signal?: AbortSignal): Promise<readonly Exercise[]>;
  // id - рядок з адреси сторінки; неіснуючий чи некоректний - NotFoundError
  getItem(id: string, signal?: AbortSignal): Promise<Exercise>;
  getItemsByCategory(category: MuscleGroup, signal?: AbortSignal): Promise<readonly Exercise[]>;
  // залежний запит варіанта 8: та сама група м'язів, інший рівень складності, без самої вправи
  getRelatedItems(item: Exercise, signal?: AbortSignal): Promise<readonly Exercise[]>;
  // пошук за назвою й описом техніки
  searchItems(query: string, signal?: AbortSignal): Promise<readonly Exercise[]>;
  getComments(itemId: string, signal?: AbortSignal): Promise<readonly ExerciseComment[]>;

  // Сторінка каталогу: пошук, фільтри, сортування й поділ на сторінки виконує джерело даних (ЛР15)
  getPage(query: CatalogQuery, signal?: AbortSignal): Promise<Page<Exercise>>;

  // Операції зміни. Повертають вправу в тому вигляді, в якому її зберіг сервер:
  // ідентифікатор нової вправи призначає він. Неіснуюча вправа - NotFoundError.
  // Автоматично не повторюються (retry.ts)
  createItem(item: NewExercise, signal?: AbortSignal): Promise<Exercise>;
  updateItem(id: string, patch: ExercisePatch, signal?: AbortSignal): Promise<Exercise>;
  deleteItem(id: string, signal?: AbortSignal): Promise<void>; // разом з коментарями до вправи
}
