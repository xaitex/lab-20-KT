// Метадані сторінки: назва вкладки, опис для пошукових систем, канонічна адреса
import { SITE_URL } from './config.js';
import { requireElement } from './dom.js';
import { buildDetailsUrl } from './format.js';
import type { Exercise } from './types/exercise.js';

export const PROJECT_NAME = 'Силовий Атлет';

export function buildPageTitle(heading: string): string {
  return `${heading} \u2013 ${PROJECT_NAME}`; // \u2013 - середнє тире, як у <title> сторінок
}

// Назва на початку робить опис зрозумілим, навіть якщо опис техніки складається з одного речення
export function buildMetaDescription(item: Pick<Exercise, 'title' | 'description'>): string {
  return `${item.title}. ${item.description ?? 'Характеристики та програма підходів за рівнями підготовки.'}`;
}

// Елемента <link rel="canonical"> у розмітці немає (адреса залежить від id), тому його створює код.
// Повторний виклик змінює наявний: дві канонічні адреси суперечили б одна одній
export function setCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (link === null) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.append(link);
  }
  link.href = href;
}

// Метадані знайденої вправи. Open Graph не змінюється: програми попереднього перегляду
// скриптів не виконують і цих змін не побачили б
export function updatePageMeta(item: Exercise): void {
  document.title = buildPageTitle(item.title);
  requireElement('meta[name="description"]', HTMLMetaElement).content = buildMetaDescription(item);
  setCanonical(buildDetailsUrl(item.id, SITE_URL));
}

// Статичний хостинг віддає сторінку неіснуючої вправи з кодом 200, а не 404.
// noindex повідомляє пошуковій системі, що індексувати її не треба
export function preventIndexing(): void {
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex';
  document.head.append(robots);
}
