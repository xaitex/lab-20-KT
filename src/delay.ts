// Затримка на основі промісу з підтримкою скасування. Очікування завершує те, що станеться першим:
// таймер або подія abort. Після цього обидва знімаються, а throwIfAborted відхиляє проміс
// з причиною скасування signal.reason; уже скасований сигнал таймера навіть не запускає
export async function delay(ms: number, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  await new Promise<void>((resolve) => {
    const finish = (): void => {
      clearTimeout(timerId);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const timerId = setTimeout(finish, ms);
    signal?.addEventListener('abort', finish);
  });
  signal?.throwIfAborted();
}
