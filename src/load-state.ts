// Стани завантаження даних з мережі. Розрізнюване об'єднання гарантує, що data є лише
// в стані успіху, а повідомлення - лише в стані помилки; набір логічних прапорців
// (isLoading, hasError, ...) допускав би неможливі поєднання на кшталт «завантаження з помилкою»
import { HttpError, isTimeoutError, NetworkError, NotFoundError, ParseError } from './errors.js';
import type { Page } from './types/catalog-query.js';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'empty' }
  | { status: 'error'; message: string; canRetry: boolean };

export interface ErrorInfo {
  message: string;
  canRetry: boolean; // чи має сенс кнопка «Спробувати ще раз»
}

// Зрозуміле повідомлення для користувача; технічний текст помилки - лише в консолі
export function describeError(error: unknown): ErrorInfo {
  if (error instanceof NotFoundError) {
    return { message: 'Вправу не знайдено.', canRetry: false };
  }
  if (error instanceof NetworkError) {
    return { message: "Немає з'єднання із сервером. Перевірте мережу.", canRetry: true };
  }
  if (isTimeoutError(error)) {
    return { message: 'Сервер не відповідає. Спробуйте ще раз трохи згодом.', canRetry: true };
  }
  if (error instanceof HttpError && (error.status >= 500 || error.status === 429)) {
    return { message: 'Сервер тимчасово недоступний.', canRetry: true };
  }
  if (error instanceof HttpError) {
    return {
      message: 'Сервер відхилив запит. Оновіть сторінку або поверніться до каталогу.',
      canRetry: false,
    };
  }
  if (error instanceof ParseError) {
    return { message: 'Сервер повернув некоректні дані.', canRetry: false };
  }
  return { message: 'Не вдалося виконати запит. Спробуйте ще раз.', canRetry: true };
}

export function toErrorState(error: unknown): LoadState<never> {
  return { status: 'error', ...describeError(error) };
}

// Порожній результат - окремий стан: користувач має побачити «нічого не знайдено», а не порожнє
// місце. Вирішує total, а не довжина data: на сторінці могли бути лише некоректні записи
export function toPageState<T>(page: Page<T>): LoadState<Page<T>> {
  return page.total === 0 ? { status: 'empty' } : { status: 'success', data: page };
}
