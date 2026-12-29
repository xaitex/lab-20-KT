// Стан виконання операції зміни у формі: вимкнені кнопки, aria-busy, повідомлення

// Поки запит виконується, кнопки вимкнено: ні подвійне натискання, ні Enter
// (його обробляє кнопка надсилання) не створять другого запиту
export function setPending(form: HTMLFormElement, pending: boolean): void {
  if (pending) {
    form.setAttribute('aria-busy', 'true');
  } else {
    form.removeAttribute('aria-busy');
  }
  for (const element of form.elements) {
    if (element instanceof HTMLButtonElement) {
      element.disabled = pending;
    }
  }
}

export type StatusKind = 'pending' | 'success' | 'error' | 'info';

// Повідомлення в області role="status"; вигляд визначає атрибут data-kind (main.css)
export function showStatus(element: HTMLElement, kind: StatusKind, text: string): void {
  element.dataset.kind = kind;
  element.textContent = text;
}

export function clearStatus(element: HTMLElement): void {
  element.textContent = '';
}
