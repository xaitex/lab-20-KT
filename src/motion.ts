// Рух в інтерфейсі (ЛР18): перевірка налаштування «зменшити рух» і View Transitions.
// Тривалості й криві задає CSS (токени --duration-* і --ease-*), тут їх немає

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function canUseViewTransitions(): boolean {
  return typeof document.startViewTransition === 'function' && !prefersReducedMotion();
}

// Виконує синхронну функцію оновлення DOM з переходом або, якщо він недоступний, без нього.
// Дані мають бути вже завантажені: поки update працює, сторінка на екрані «заморожена».
// Проміс завершується разом з анімацією, тож дії, які не повинні її чекати (фокус), - в update
export async function updateWithTransition(update: () => void): Promise<void> {
  if (!canUseViewTransitions()) {
    update();
    return;
  }
  const transition = document.startViewTransition(update);
  await transition.finished;
}

// Однакове ім'я на двох сторінках (або до й після оновлення) означає «це те саме зображення».
// Префікс обов'язковий: ідентифікатор 1f3a починається з цифри, тож сам по собі не є іменем CSS
export function setTransitionName(image: HTMLImageElement, id: string): void {
  image.style.viewTransitionName = `item-${CSS.escape(id)}`;
}
