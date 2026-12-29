// Справжня розмітка сторінок і фрагментів: якщо шаблон розійдеться з кодом, тест не пройде.
// DOMParser скриптів не виконує й директиви include лишає коментарями
import adminHtml from '../admin.html?raw';
import detailsHtml from '../details.html?raw';
import catalogHtml from '../index.html?raw';
import headerHtml from '../partials/site-header.html?raw';

function open(html: string): void {
  const page = new DOMParser().parseFromString(html, 'text/html');
  document.body.replaceChildren(...page.body.childNodes);
}

export const openCatalog = (): void => {
  open(catalogHtml);
};

export const openDetails = (): void => {
  open(detailsHtml);
};

export const openAdmin = (): void => {
  open(adminHtml);
};

export const openHeader = (): void => {
  open(headerHtml);
};
