// Адреси зображень: файли images/<id>-<ширина>.webp підготовлено заздалегідь у кількох ширинах.
// Лише чисті функції й константи: DOM тут немає, тож модуль перевіряється в Node.js

// Ширини файлів для карток, усі в пропорціях 4 : 3
export const IMAGE_WIDTHS = [320, 480, 640, 960] as const;

// Кадри сторінки деталей: повний 3 : 2 для широкого екрана і крупний план 1 : 1 для вузького
export const WIDE_WIDTHS = [480, 960, 1440] as const;
// 720 - для телефонів із щільністю 1.75-2: файл 640 для них замалий, а 960 завеликий
export const SQUARE_WIDTHS = [320, 640, 720, 960] as const;

// Ширина зображення в сітці каталогу: ширина картки мінус її поля 2 x 1rem.
// Від 72rem - три стовпці поряд із панеллю фільтрів, від 64rem - два; без панелі
// від 54rem - три, від 36rem - два, вужче - один. Розрахунок - у docs/responsive.md
export const CARD_SIZES = [
  '(width >= 72rem) 14.25rem',
  '(width >= 64rem) calc(50vw - 12rem)',
  '(width >= 54rem) calc(33vw - 3rem)',
  '(width >= 36rem) calc(50vw - 3.5rem)',
  'calc(100vw - 4rem)',
].join(', ');

// Адреса відносна, як і решта посилань сторінок: працює і локально, і в підкаталозі GitHub Pages
export function buildImagePath(id: string, width: number): string {
  return `images/${encodeURIComponent(id)}-${String(width)}.webp`;
}

export function buildSrcset(id: string, widths: readonly number[]): string {
  return widths.map((width) => `${buildImagePath(id, width)} ${String(width)}w`).join(', ');
}
