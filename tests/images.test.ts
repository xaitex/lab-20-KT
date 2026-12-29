import { describe, expect, it } from 'vitest';
import {
  buildImagePath,
  buildSrcset,
  CARD_SIZES,
  IMAGE_WIDTHS,
  SQUARE_WIDTHS,
  WIDE_WIDTHS,
} from '../src/images.js';

describe('buildImagePath', () => {
  it.each([
    ['звичайний ідентифікатор', 'e1', 'images/e1-320.webp'],
    ['пробіл кодується', 'my squat', 'images/my%20squat-320.webp'],
    ['скісна риска не створює каталогу', 'a/b', 'images/a%2Fb-320.webp'],
  ])('%s', (_label, id, expected) => {
    expect(buildImagePath(id, 320)).toBe(expected);
  });
});

describe('buildSrcset', () => {
  it('перелічує адреси з ширинами за зростанням', () => {
    expect(buildSrcset('e1', IMAGE_WIDTHS)).toBe(
      'images/e1-320.webp 320w, images/e1-480.webp 480w, images/e1-640.webp 640w, images/e1-960.webp 960w',
    );
  });

  it('для порожнього переліку ширин дає порожній рядок', () => {
    expect(buildSrcset('e1', [])).toBe('');
  });

  it.each([
    ['картка', IMAGE_WIDTHS],
    ['широкий кадр', WIDE_WIDTHS],
    ['квадратний кадр', SQUARE_WIDTHS],
  ])('ширини зростають: %s', (_label, widths) => {
    expect([...widths]).toEqual([...widths].sort((a, b) => a - b));
  });
});

it('CARD_SIZES не змінилося випадково: значення розраховано за сіткою каталогу', () => {
  expect(CARD_SIZES).toBe(
    '(width >= 72rem) 14.25rem, (width >= 64rem) calc(50vw - 12rem), (width >= 54rem) calc(33vw - 3rem), (width >= 36rem) calc(50vw - 3.5rem), calc(100vw - 4rem)',
  );
});
