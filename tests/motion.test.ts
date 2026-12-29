import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  canUseViewTransitions,
  prefersReducedMotion,
  updateWithTransition,
} from '../src/motion.js';

interface FakeBrowser {
  queries: string[];
  started: number;
  finish: () => void; // завершує анімацію підробленого переходу
}

// jsdom не має ні matchMedia, ні переходів. reduce - налаштування «зменшити рух»,
// supported - чи є в браузері startViewTransition
function fakeBrowser({ reduce = false, supported = true } = {}): FakeBrowser {
  let finish = (): void => undefined;
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const browser: FakeBrowser = { queries: [], started: 0, finish };
  vi.stubGlobal('matchMedia', (query: string) => {
    browser.queries.push(query);
    return { matches: reduce };
  });
  if (supported) {
    Object.assign(document, {
      startViewTransition: (update: () => void) => {
        browser.started += 1;
        update();
        return { finished };
      },
    });
  }
  return browser;
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'startViewTransition');
});

describe('prefersReducedMotion', () => {
  it('перевіряє саме медіазапит prefers-reduced-motion: reduce', () => {
    const browser = fakeBrowser({ reduce: true });
    expect(prefersReducedMotion()).toBe(true);
    expect(browser.queries).toEqual(['(prefers-reduced-motion: reduce)']);
  });

  it('повертає false без налаштування', () => {
    fakeBrowser();
    expect(prefersReducedMotion()).toBe(false);
  });
});

describe('canUseViewTransitions', () => {
  it.each([
    ['є підтримка, рух дозволено', { reduce: false, supported: true }, true],
    ['є підтримка, рух зменшено', { reduce: true, supported: true }, false],
    ['немає підтримки', { reduce: false, supported: false }, false],
  ])('%s', (_label, settings, expected) => {
    fakeBrowser(settings);
    expect(canUseViewTransitions()).toBe(expected);
  });
});

describe('updateWithTransition', () => {
  it.each([
    ['без підтримки', { reduce: false, supported: false }],
    ['зі зменшеним рухом', { reduce: true, supported: true }],
  ])('%s оновлює сторінку одразу й без переходу', async (_label, settings) => {
    const browser = fakeBrowser(settings);
    const update = vi.fn();
    const done = updateWithTransition(update);
    expect(update).toHaveBeenCalledOnce();
    expect(browser.started).toBe(0);
    await done;
  });

  it('чекає, доки анімація завершиться', async () => {
    const browser = fakeBrowser();
    const update = vi.fn();
    const settled = vi.fn();
    const done = updateWithTransition(update).then(settled);
    await Promise.resolve();
    expect(update).toHaveBeenCalledOnce();
    expect(browser.started).toBe(1);
    expect(settled).not.toHaveBeenCalled();
    browser.finish();
    await done;
    expect(settled).toHaveBeenCalledOnce();
  });

  it('не губить помилку оновлення', async () => {
    fakeBrowser({ supported: false });
    const failing = updateWithTransition(() => {
      throw new Error('збій рендеру');
    });
    await expect(failing).rejects.toThrow('збій рендеру');
  });
});
