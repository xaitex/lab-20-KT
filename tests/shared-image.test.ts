import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPreview } from '../src/shared-image.js';

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createPreview', () => {
  it("створює зображення з картки з тим самим ім'ям переходу", () => {
    sessionStorage.setItem('strength-athlete:image:e1', 'http://localhost/images/e1-480.webp');
    const image = createPreview('e1');
    expect(image?.src).toBe('http://localhost/images/e1-480.webp');
    expect(image?.alt).toBe('');
  });

  it('небезпечну адресу зі сховища не використовує', () => {
    sessionStorage.setItem('strength-athlete:image:e1', 'data:image/svg+xml,<svg/>');
    expect(createPreview('e1')).toBeNull();
  });

  it('сторінку відкрито напряму - зображення немає', () => {
    expect(createPreview('e1')).toBeNull();
  });

  it('сховище заборонено - зображення немає, помилки теж', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('Заборонено', 'SecurityError');
    });
    expect(createPreview('e1')).toBeNull();
  });
});
