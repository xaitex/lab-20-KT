// Спільні частини сторінок (ЛР19): під час збирання й у сервері розробки директива
// <!-- include: site-header.html --> замінюється вмістом файлу з каталогу partials/.
// Код виконується в Node.js, тому його перевіряє tsconfig.node.json
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';

const INCLUDE = /<!--\s*include:(.*?)-->/g;
const PARTIAL_NAME = /^[\w-]+\.html$/;

export function readPartial(directory: string, name: string): string {
  return readFileSync(resolve(directory, name), 'utf-8').trim();
}

// Посилання на поточну сторінку. Застосовується лише до фрагментів: у вмісті сторінки
// таке саме посилання (наприклад, у шаблоні картки) позначати не можна.
// Адреси у фрагментах починаються з %BASE_URL%, бо на сторінці 404 відносні не працюють (ЛР20).
// Саме значення підставляє Vite після цього модуля
export function markCurrentPage(html: string, page: string): string {
  const href = `href="%BASE_URL%${page}"`;
  return html.replaceAll(href, `${href} aria-current="page"`);
}

// load передається параметром: модуль розширення читає файл, а тест - об'єкт.
// Директива з шляхом (../secret.txt) - помилка збирання, а не коментар, який ніхто не помітить
export function includePartials(
  html: string,
  page: string,
  load: (name: string) => string,
): string {
  return html.replace(INCLUDE, (_directive, value: string) => {
    const name = value.trim();
    if (!PARTIAL_NAME.test(name)) {
      throw new Error(
        `${page}: у директиві include має бути лише ім'я файлу .html, а не «${name}»`,
      );
    }
    return markCurrentPage(load(name), page);
  });
}

export function htmlPartials(directory: string): Plugin {
  return {
    name: 'html-partials',
    transformIndexHtml: {
      order: 'pre', // до обробки HTML самим Vite: він має побачити посилання й скрипти з фрагментів
      handler(html, context) {
        return includePartials(html, basename(context.filename), (name) =>
          readPartial(directory, name),
        );
      },
    },
    // Vite не знає, що сторінка залежить від фрагментів: каталог треба спостерігати окремо
    configureServer(server) {
      server.watcher.add(directory);
      server.watcher.on('change', (file) => {
        if (dirname(resolve(file)) === directory) {
          server.hot.send({ type: 'full-reload' });
        }
      });
    },
  };
}

// ---------- Модуль, якого чекає перший кадр ----------

const BUILT_MODULE = '<script type="module" crossorigin';

// Vite створює тег модуля заново й губить атрибути id та blocking="render", а без них після переходу
// з каталогу перший кадр з'явився б без зображення (ЛР18). Якщо Vite змінить вигляд тегу,
// збирання зупиниться, а не опублікує сторінку без переходу
export function addRenderBlocking(html: string, id: string): string {
  if (!html.includes(BUILT_MODULE)) {
    throw new Error(`Не знайдено зібраний модуль для ${id}`);
  }
  return html.replace(
    BUILT_MODULE,
    `<script type="module" id="${id}" blocking="render" crossorigin`,
  );
}

export function renderBlockingModule(page: string, id: string): Plugin {
  return {
    name: 'render-blocking-module',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html, context) =>
        basename(context.filename) === page ? addRenderBlocking(html, id) : html,
    },
  };
}
