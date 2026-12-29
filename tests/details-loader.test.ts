// @vitest-environment node
// DOM тут не потрібен, а в jsdom AbortSignal належить Node.js, а DOMException - jsdom: instanceof не збігся б
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../src/catalog-loader.js';
import { comments } from '../src/comments-data.js';
import { exercises } from '../src/data.js';
import { loadDetails, RELATED_LIMIT } from '../src/details-loader.js';
import { NetworkError, NotFoundError, ServiceError } from '../src/errors.js';
import { createMockService, DEFAULT_MOCK_OPTIONS } from '../src/mock-service.js';
import { DEFAULT_QUERY } from '../src/types/catalog-query.js';

const service = createMockService(exercises, comments, {
  ...DEFAULT_MOCK_OPTIONS,
  minDelayMs: 0,
  maxDelayMs: 0,
});

describe('loadDetails', () => {
  it('дає вправу, її коментарі й до трьох вправ тієї самої групи іншого рівня', async () => {
    const data = await loadDetails(service, 'e1');
    expect(data.item.id).toBe('e1');
    expect(data.comments).toHaveLength(3);
    expect(data.related.length).toBeGreaterThan(0);
    expect(data.related.length).toBeLessThanOrEqual(RELATED_LIMIT);
    for (const other of data.related) {
      expect(other.category).toBe(data.item.category);
      expect(other.difficulty).not.toBe(data.item.difficulty);
    }
  });

  it('збій коментарів не заважає показати вправу', async () => {
    const broken = {
      ...service,
      getComments: () => Promise.reject(new ServiceError('Коментарі недоступні')),
    };
    await expect(loadDetails(broken, 'e1')).resolves.toMatchObject({
      item: { id: 'e1' },
      comments: null,
    });
  });

  it('без вправи - NotFoundError', async () => {
    await expect(loadDetails(service, 'x9')).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('loadCatalog', () => {
  it('повертає стан із даними', async () => {
    const state = await loadCatalog(service, DEFAULT_QUERY, new AbortController().signal);
    expect(state).toMatchObject({ status: 'success', data: { total: exercises.length } });
  });

  it('помилку записує в консоль і повертає як стан', async () => {
    const consoleError = vi.spyOn(console, 'error').mockReturnValue();
    const error = new NetworkError();
    const broken = { ...service, getPage: () => Promise.reject(error) };
    const state = await loadCatalog(broken, DEFAULT_QUERY, new AbortController().signal);
    expect(state).toMatchObject({ status: 'error', canRetry: true });
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(error);
    consoleError.mockRestore();
  });

  it('для скасованого запиту повертає null: показувати нічого не треба', async () => {
    await expect(loadCatalog(service, DEFAULT_QUERY, AbortSignal.abort())).resolves.toBeNull();
  });
});
