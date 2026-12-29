// Адреси, отримані ззовні (дані сервісу, сховище), перед записом у href або src (ЛР20).
// Перелік дозволених протоколів, а не заборонених: javascript:, data:, blob: і все, про що тут
// не згадали, не пройде. URL розбирає рядок так само, як браузер, тож ні регістр, ні пробіл
// на початку перевірку не обходять
const ALLOWED_PROTOCOLS = ['https:', 'http:'] as const;

export function toSafeUrl(value: string, base: string): string | null {
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return null;
  }
  return ALLOWED_PROTOCOLS.some((protocol) => protocol === url.protocol) ? url.href : null;
}

// Адреса не пройшла перевірку - замість посилання лишається його вміст.
// Посилання вже має бути вставлене в елемент або фрагмент: інакше замінювати нічого
export function setSafeHref(link: HTMLAnchorElement, address: string): void {
  const href = toSafeUrl(address, document.baseURI);
  if (href === null) {
    link.replaceWith(...link.childNodes);
  } else {
    link.href = href;
  }
}
