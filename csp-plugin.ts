// Політика безпеки вмісту (ЛР20): другий рівень захисту на випадок, якщо рядок з даних усе ж
// потрапить у розмітку. GitHub Pages не дає задавати заголовки, тому політика - в <meta>.
// Лише для зібраного сайту: сервер розробки Vite сам додає вбудовані скрипти й стилі.
// Код виконується в Node.js, його перевіряє tsconfig.node.json
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

// Скрипти без атрибутів. Модулі мають src, а application/ld+json - дані, браузер їх не виконує
const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/g;

// Браузер рахує хеш після розбору HTML, де \r\n уже замінено на \n. Без тієї самої заміни
// хеш файлу, збереженого у Windows, не збігся б, і скрипт теми було б заблоковано
export function hashInlineScripts(html: string): string[] {
  return Array.from(html.matchAll(INLINE_SCRIPT), ([, content = '']) => {
    const digest = createHash('sha256').update(content.replaceAll('\r\n', '\n')).digest('base64');
    return `'sha256-${digest}'`;
  });
}

export function buildPolicy(scriptHashes: readonly string[], apiOrigin: string): string {
  return [
    "default-src 'self'",
    ["script-src 'self'", ...scriptHashes].join(' '),
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'", // відео й субтитри сторінки «Про проєкт» - лише з власного домену
    `connect-src 'self' ${apiOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function contentSecurityPolicy(apiOrigin: string): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post', // після підстановки фрагментів: хеш рахується для остаточного тексту скрипту
      handler: (html) => [
        {
          tag: 'meta',
          attrs: {
            'http-equiv': 'Content-Security-Policy',
            content: buildPolicy(hashInlineScripts(html), apiOrigin),
          },
          injectTo: 'head-prepend', // політика діє лише на те, що стоїть після неї
        },
      ],
    },
  };
}
