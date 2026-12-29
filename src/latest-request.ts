// Скасування застарілих запитів і обмеження часу.
// createLatestRequest пам'ятає останній контролер у замиканні (як debounce пам'ятає таймер):
// кожен новий сигнал скасовує попередній запит, тож застарілий результат не перезапише новий
export function createLatestRequest(): () => AbortSignal {
  let controller: AbortController | null = null;
  return () => {
    controller?.abort();
    controller = new AbortController();
    return controller.signal;
  };
}

// Сигнал, що спрацює або після скасування ззовні, або через ms мілісекунд
// (тоді причина - DOMException з ім'ям TimeoutError)
export function withTimeout(signal: AbortSignal, ms: number): AbortSignal {
  return AbortSignal.any([signal, AbortSignal.timeout(ms)]);
}
