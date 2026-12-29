// @vitest-environment node
// DOM тут не потрібен, а в jsdom AbortSignal належить Node.js, а DOMException - jsdom: instanceof не збігся б
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { delay } from '../src/delay.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('delay', () => {
  it('завершується рівно через указаний час', async () => {
    const done = vi.fn();
    const pending = delay(1000).then(done);
    await vi.advanceTimersByTimeAsync(999);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalledOnce();
    await pending;
  });

  it('з уже скасованим сигналом відхиляється й не запускає таймера', async () => {
    await expect(delay(1000, AbortSignal.abort())).rejects.toMatchObject({ name: 'AbortError' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('скасування під час очікування зупиняє таймер і передає причину', async () => {
    const controller = new AbortController();
    const pending = delay(1000, controller.signal);
    const reason = new Error('новий запит');
    controller.abort(reason);
    await expect(pending).rejects.toBe(reason);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('скасування після завершення нічого не змінює', async () => {
    const controller = new AbortController();
    const pending = delay(10, controller.signal);
    await vi.advanceTimersByTimeAsync(10);
    await expect(pending).resolves.toBeUndefined();
    controller.abort();
    await expect(pending).resolves.toBeUndefined();
  });

  it('паралельні очікування тривають стільки, скільки одне', async () => {
    const done = vi.fn();
    const pending = Promise.all([delay(100), delay(100), delay(100)]).then(done);
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toHaveBeenCalledOnce();
    await pending;
  });
});
