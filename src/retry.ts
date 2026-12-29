// Автоматичний повтор тимчасових збоїв з експоненційною затримкою й випадковою складовою
import { REQUEST_TIMEOUT_MS } from './config.js';
import { delay } from './delay.js';
import { HttpError, isTimeoutError, NetworkError } from './errors.js';
import type { ExerciseService } from './exercise-service.js';
import { withTimeout } from './latest-request.js';

export interface RetryOptions {
  attempts: number; // усього спроб, разом з першою
  baseDelayMs: number; // пауза після першої невдачі - від половини до повного значення
  signal?: AbortSignal; // скасування перериває і спробу, і паузу між спробами
  random?: () => number; // джерело випадкових чисел; у перевірках - стале значення
}

export const DEFAULT_RETRY: Readonly<RetryOptions> = Object.freeze({
  attempts: 3,
  baseDelayMs: 500,
});

// Повторюються лише тимчасові збої: немає з'єднання, 5xx, 429 (забагато запитів) і тайм-аут.
// 404 та інші 4xx, ParseError і скасування постійні: повтор дав би той самий результат
export function isRetryable(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted === true) {
    return false;
  }
  if (error instanceof NetworkError) {
    return true;
  }
  if (error instanceof HttpError) {
    return error.status >= 500 || error.status === 429;
  }
  return isTimeoutError(error);
}

// Пауза перед спробою attempt + 1: експонента 500, 1000, 2000 мс, з якої випадкова складова
// (jitter) залишає від половини до повного значення, щоб клієнти не повторювали запити одночасно
export function backoffDelay(
  attempt: number,
  baseDelayMs: number,
  random: () => number = Math.random,
): number {
  const exponential = baseDelayMs * 2 ** (attempt - 1);
  return Math.round(exponential / 2 + random() * (exponential / 2));
}

// Цикл без умови завершується лише через return або throw - компілятор це розуміє
export async function retry<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation(attempt);
    } catch (error) {
      if (attempt >= options.attempts || !isRetryable(error, options.signal)) {
        throw error;
      }
      const pause = backoffDelay(attempt, options.baseDelayMs, options.random);
      await delay(pause, options.signal);
    }
  }
}

// Обгортка сервісу: методи читання повторюються за політикою retry, а кожна спроба
// отримує власний тайм-аут - інакше перша повільна спроба забрала б увесь час
export function withRetry(
  service: ExerciseService,
  options: Omit<RetryOptions, 'signal'> = DEFAULT_RETRY,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): ExerciseService {
  const attemptSignal = (signal?: AbortSignal): AbortSignal =>
    signal === undefined ? AbortSignal.timeout(timeoutMs) : withTimeout(signal, timeoutMs);
  function run<T>(call: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal): Promise<T> {
    return retry(() => call(attemptSignal(signal)), { ...options, signal });
  }
  // Операції зміни: той самий тайм-аут, але одна спроба. Якщо відповідь на POST загубилася,
  // клієнт не знає, чи створено запис, і автоматичний повтор міг би створити дублікат
  function runOnce<T>(call: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal): Promise<T> {
    return call(attemptSignal(signal));
  }
  return {
    getItems: (signal) => run((s) => service.getItems(s), signal),
    getItem: (id, signal) => run((s) => service.getItem(id, s), signal),
    getItemsByCategory: (category, signal) =>
      run((s) => service.getItemsByCategory(category, s), signal),
    getRelatedItems: (item, signal) => run((s) => service.getRelatedItems(item, s), signal),
    searchItems: (query, signal) => run((s) => service.searchItems(query, s), signal),
    getComments: (itemId, signal) => run((s) => service.getComments(itemId, s), signal),
    getPage: (query, signal) => run((s) => service.getPage(query, s), signal),
    createItem: (item, signal) => runOnce((s) => service.createItem(item, s), signal),
    updateItem: (id, patch, signal) => runOnce((s) => service.updateItem(id, patch, s), signal),
    deleteItem: (id, signal) => runOnce((s) => service.deleteItem(id, s), signal),
  };
}
