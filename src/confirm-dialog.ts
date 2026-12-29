// Підтвердження незворотної дії в елементі <dialog>. Форма діалогу має method="dialog":
// кнопка закриває його, а її value потрапляє в returnValue
export function askConfirmation(dialog: HTMLDialogElement): Promise<boolean> {
  // Закриття клавішею Esc не змінює returnValue. Без скидання після одного підтвердження,
  // що завершилося збоєм, Esc у наступному діалозі означав би згоду
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener(
      'close',
      () => {
        resolve(dialog.returnValue === 'confirm');
      },
      { once: true },
    );
  });
}
