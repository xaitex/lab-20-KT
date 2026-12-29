import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import { contentSecurityPolicy } from './csp-plugin.js';
import { htmlPartials, renderBlockingModule } from './html-partials.js';
import { API_BASE_URL } from './src/config.js';

export default defineConfig({
  // Каталог сайту на GitHub Pages. Адреса повна, а не './': сторінку 404 сервер віддає за адресою
  // будь-якої глибини, і відносні шляхи до стилів і скриптів там вели б не туди
  base: '/lab-20-KT/',
  appType: 'mpa', // кілька сторінок: на невідому адресу - 404, а не index.html
  plugins: [
    htmlPartials(resolve(import.meta.dirname, 'partials')),
    renderBlockingModule('details.html', 'details-module'),
    contentSecurityPolicy(new URL(API_BASE_URL).origin),
  ],
  build: {
    rolldownOptions: {
      // без переліку Vite зібрав би лише index.html
      input: {
        main: 'index.html',
        details: 'details.html',
        about: 'about.html',
        admin: 'admin.html',
        adminEdit: 'admin-edit.html',
        notFound: '404.html',
      },
    },
  },
  test: {
    environment: 'jsdom',
    pool: 'vmThreads', // одне середовище jsdom на потік, а не на кожен файл
    coverage: {
      include: ['src/**/*.ts', 'html-partials.ts', 'csp-plugin.ts'],
      exclude: ['src/types/**'],
      reporter: [['text', { skipFull: false }], 'html'],
      thresholds: {
        // модулі обробки даних, збереження й клієнта API
        'src/{storage,user-state,http-service,mock-service,retry,delay,debounce,latest-request,errors,load-state}.ts':
          { lines: 80 },
        'src/{collection,paginate,catalog-query,parse,guards,format,validators,form-data,form-values,item-diff,item-draft}.ts':
          { lines: 80 },
      },
    },
  },
});
