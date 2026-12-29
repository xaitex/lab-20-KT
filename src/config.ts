// Налаштування джерела даних. Базова адреса закінчується скісною рискою:
// new URL('exercises', 'http://localhost:3000/') дає http://localhost:3000/exercises,
// а без риски відносний шлях замінив би останній сегмент базової адреси
export const API_BASE_URL = 'http://localhost:3000/';

// Адреса опублікованого сайту: канонічні адреси й структуровані дані мають бути абсолютними
// й однаковими, звідки б сторінку не відкрили
export const SITE_URL = 'https://xaitex.github.io/lab-20-KT/';

// Тайм-аут однієї спроби запиту
export const REQUEST_TIMEOUT_MS = 5000;

// Звідки сторінки беруть дані: 'api' - json-server, 'mock' - імітація з ЛР13
export type DataSource = 'api' | 'mock';

// Параметр ?source=api або ?source=mock має пріоритет. Без нього: на локальному
// сервері розробки - API, на будь-якому іншому хості (GitHub Pages) - імітація,
// бо json-server там не запущено
export function readDataSource(url: URL): DataSource {
  const source = url.searchParams.get('source');
  if (source === 'api' || source === 'mock') {
    return source;
  }
  return url.hostname === 'localhost' || url.hostname === '127.0.0.1' ? 'api' : 'mock';
}
