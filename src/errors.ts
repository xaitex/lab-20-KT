// Власні класи помилок: код, що обробляє помилку, має розуміти, що сталося.
// ServiceError - сервіс недоступний або відповідь некоректна (можна спробувати ще раз),
// NotFoundError - вправи не існує (повторна спроба нічого не дасть).
// Скасування - не помилка сервісу, його розпізнає isAbortError.
// Поля оголошено окремо від конструктора: скорочений запис constructor(readonly id: string)
// генерує код і заборонений параметром erasableSyntaxOnly
export class ServiceError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ServiceError';
  }
}

export class NotFoundError extends ServiceError {
  readonly id: string;

  constructor(id: string) {
    super(`Вправу «${id}» не знайдено`);
    this.name = 'NotFoundError';
    this.id = id;
  }
}

// Скасування (abort() без причини) дає DOMException з ім'ям AbortError,
// сигнал AbortSignal.timeout - DOMException з ім'ям TimeoutError
export function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError')
  );
}

export function isTimeoutError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'TimeoutError';
}

// ---------- Помилки HTTP-клієнта (ЛР14) ----------

// Відповідь отримано, але з кодом поза 200-299: 4xx - помилка в запиті, 5xx - збій сервера.
// fetch такий проміс не відхиляє, тому клієнт перевіряє response.ok сам
export class HttpError extends ServiceError {
  readonly status: number;

  constructor(status: number, url: string) {
    super(`Сервер відповів ${String(status)} на запит ${url}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

// Відповіді немає взагалі: сервер недоступний, немає мережі, запит заблоковано.
// Вихідний TypeError від fetch зберігається в cause
export class NetworkError extends ServiceError {
  constructor(options?: ErrorOptions) {
    super("Немає з'єднання із сервером", options);
    this.name = 'NetworkError';
  }
}

// Код 200, але тіло не є JSON потрібної форми
export class ParseError extends ServiceError {
  constructor(options?: ErrorOptions) {
    super('Сервер повернув дані, що не відповідають моделі', options);
    this.name = 'ParseError';
  }
}
