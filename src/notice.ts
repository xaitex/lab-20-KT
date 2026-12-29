// Повідомлення про результат операції, після якої відкривається інша сторінка.
// В адресі - лише ключ (?notice=created), а текст - у коді: інакше будь-хто міг би створити
// посилання, яке показує на сайті довільне «повідомлення»
export const NOTICES = {
  created: 'Вправу додано.',
  deleted: 'Вправу видалено.',
} as const satisfies Record<string, string>;

export type Notice = keyof typeof NOTICES;

// Object.hasOwn, а не in: рядок 'toString' теж «є» в об'єкті, але в його прототипі
function isNotice(value: string): value is Notice {
  return Object.hasOwn(NOTICES, value);
}

// null - параметра немає або його значення стороннє
export function readNotice(params: URLSearchParams): Notice | null {
  const value = params.get('notice');
  return value !== null && isNotice(value) ? value : null;
}

// Відносна адреса сторінки з повідомленням для переходу після операції
export function withNotice(href: string, notice: Notice): string {
  const url = new URL(href, window.location.href);
  url.searchParams.set('notice', notice);
  return url.href;
}

// Показує повідомлення в області role="status" і прибирає параметр з адреси:
// після перезавантаження чи копіювання посилання воно не з'явиться знову
export function showNotice(element: HTMLElement): void {
  const url = new URL(window.location.href);
  const notice = readNotice(url.searchParams);
  if (notice !== null) {
    element.textContent = NOTICES[notice];
  }
  if (url.searchParams.has('notice')) {
    url.searchParams.delete('notice');
    window.history.replaceState(null, '', url);
  }
}
