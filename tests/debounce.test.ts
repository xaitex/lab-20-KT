import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { debounce } from '../src/debounce.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('debounce', () => {
  it('викликає функцію один раз з останнім аргументом', () => {
    const callback = vi.fn();
    const search = debounce(callback, 300);
    search('ж');
    vi.advanceTimersByTime(200);
    search('жи');
    vi.advanceTimersByTime(200);
    search('жим');
    vi.advanceTimersByTime(299);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledExactlyOnceWith('жим');
  });

  it('після паузи працює знову', () => {
    const callback = vi.fn();
    const search = debounce(callback, 300);
    search('жим');
    vi.advanceTimersByTime(300);
    search('тяга');
    vi.advanceTimersByTime(300);
    expect(callback.mock.calls).toEqual([['жим'], ['тяга']]);
  });
});
