import { expect, it } from 'vitest';
import { calculateStats, countByCategory, countByDifficulty } from '../src/collection.js';
import { requireElement } from '../src/dom.js';
import { renderStats } from '../src/stats.js';
import { findExercise } from './helpers.js';
import { openCatalog } from './pages.js';

function readPairs(name: string): Record<string, string> {
  const items = document.querySelectorAll(`[data-stats="${name}"] .stats__item`);
  return Object.fromEntries(
    Array.from(items, (item) => [
      item.querySelector('dt')?.textContent ?? '',
      item.querySelector('dd')?.textContent ?? '',
    ]),
  );
}

it.each([
  ['дві вправи', [findExercise('e1'), findExercise('e2')], '28,5', '25', '1'],
  ['порожня сторінка', [], '-', '-', '0'],
])('renderStats: %s', (_label, items, average, min, legs) => {
  openCatalog();
  const panel = requireElement('#stats-section', HTMLElement);
  renderStats(panel, 15, calculateStats(items), countByCategory(items), countByDifficulty(items));
  expect(readPairs('summary')).toMatchObject({
    'Відібрано вправ': '15',
    'На цій сторінці': String(items.length),
    'Середній обсяг, повторень': average,
    'Найменший обсяг': min,
  });
  expect(readPairs('categories')).toMatchObject({ 'Ноги та сідниці': legs });
  expect(Object.keys(readPairs('levels'))).toEqual(['Початковий', 'Середній', 'Високий']);
});
