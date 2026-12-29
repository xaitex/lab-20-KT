// Зображення, яке «перелітає» з картки на сторінку деталей (ЛР18). Новий стан переходу браузер
// знімає до першого кадру сторінки, а вправа приходить з сервісу пізніше: імені на головному
// зображенні тоді ще немає. Тому сторінка, яку залишають, запам'ятовує показане зображення,
// а сторінка деталей малює його одразу, на час завантаження
import { setTransitionName } from './motion.js';
import { getStorage, readItem, writeItem } from './storage.js';

const keyOf = (id: string): string => `strength-athlete:image:${id}`;

// Обробник pageswap: подія є лише в браузерах з переходами між сторінками. activation дорівнює
// null, коли відкривають чужий сайт
export function rememberImage({ activation }: PageSwapEvent): void {
  const address = activation?.entry.url ?? null;
  const id = address === null ? null : new URL(address).searchParams.get('id');
  if (id === null) {
    return;
  }
  const image = document.querySelector(`#exercise-${CSS.escape(id)} .card__image`);
  if (image instanceof HTMLImageElement && image.currentSrc !== '') {
    writeItem(getStorage('sessionStorage'), keyOf(id), image.currentSrc);
  }
}

// Зображення з картки або null (сторінку відкрито напряму чи сховище недоступне).
// alt порожній: про завантаження повідомляє статус, а опис матиме головне зображення
export function createPreview(id: string): HTMLImageElement | null {
  const src = readItem(getStorage('sessionStorage'), keyOf(id));
  if (src === null) {
    return null;
  }
  const image = document.createElement('img');
  image.src = src;
  image.className = 'details__preview';
  image.alt = '';
  image.width = 640;
  image.height = 480;
  setTransitionName(image, id);
  return image;
}
