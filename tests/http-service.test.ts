// @vitest-environment node
// DOM тут не потрібен, а в jsdom AbortSignal належить Node.js, а DOMException - jsdom: instanceof не збігся б
import { describe, expect, it } from 'vitest';
import { HttpError, NetworkError, NotFoundError, ParseError } from '../src/errors.js';
import { buildSearchParams, buildUrl, createHttpService } from '../src/http-service.js';
import { toNewExercise } from '../src/item-draft.js';
import { DEFAULT_QUERY } from '../src/types/catalog-query.js';
import { draft, fakeFetch, findExercise, json } from './helpers.js';

const BASE = 'http://localhost:3000/';
const sample = findExercise('e1');

function setup(reply: () => Response): ReturnType<typeof fakeFetch> & {
  service: ReturnType<typeof createHttpService>;
} {
  const fake = fakeFetch(reply);
  return { ...fake, service: createHttpService(BASE, fake.fetchFn) };
}

describe('buildUrl', () => {
  it.each([
    ['базова адреса зі скісною рискою', BASE, 'http://localhost:3000/exercises'],
    ['без риски останній сегмент замінюється', `${BASE}api`, 'http://localhost:3000/exercises'],
    ['з рискою зберігається', `${BASE}api/`, 'http://localhost:3000/api/exercises'],
  ])('%s', (_label, base, expected) => {
    expect(buildUrl(base, 'exercises').href).toBe(expected);
  });
});

describe('buildSearchParams', () => {
  it('нормалізує запит і кодує умову _where', () => {
    const url = buildUrl(BASE, 'exercises', buildSearchParams('  Жим  '));
    expect(url.search).not.toContain('{');
    expect(JSON.parse(url.searchParams.get('_where') ?? '')).toEqual({
      or: [{ title: { contains: 'жим' } }, { description: { contains: 'жим' } }],
    });
  });

  it('порожній запит не додає параметрів', () => {
    expect(buildSearchParams('   ')).toEqual({});
  });
});

describe('читання', () => {
  it('getItems: GET із заголовком Accept, некоректний елемент відкинуто', async () => {
    const { service, calls } = setup(() => json([sample, { id: 'bad' }]));
    await expect(service.getItems()).resolves.toEqual([sample]);
    expect(calls).toEqual([
      {
        method: 'GET',
        url: `${BASE}exercises`,
        body: null,
        accept: 'application/json',
        contentType: null,
      },
    ]);
  });

  it('getItem кодує ідентифікатор як один сегмент шляху', async () => {
    const { service, calls } = setup(() => json(sample));
    await expect(service.getItem('a/b?c')).resolves.toEqual(sample);
    expect(calls[0]?.url).toBe(`${BASE}exercises/a%2Fb%3Fc`);
  });

  it('getRelatedItems відбирає на сервері: та сама група, інший рівень, інша вправа', async () => {
    const { service, calls } = setup(() => json([]));
    await service.getRelatedItems(sample);
    const { searchParams } = new URL(calls[0]?.url ?? BASE);
    expect(Object.fromEntries(searchParams)).toEqual({
      category: 'legs',
      'difficulty:ne': 'advanced',
      'id:ne': 'e1',
    });
  });

  it('getItemsByCategory, searchItems і getComments додають свої параметри', async () => {
    const { service, calls } = setup(() => json([]));
    await service.getItemsByCategory('chest');
    await service.searchItems('жим');
    await service.getComments('e1');
    expect(calls[0]?.url).toBe(`${BASE}exercises?category=chest`);
    expect(calls[1]?.url).toContain('_where=');
    expect(calls[2]?.url).toBe(`${BASE}comments?exerciseId=e1`);
  });

  it('getPage перетворює відповідь json-server на сторінку каталогу', async () => {
    const page = { first: 1, prev: 1, next: null, last: 2, pages: 2, items: 7, data: [sample] };
    const { service, calls } = setup(() => json(page));
    await expect(service.getPage({ ...DEFAULT_QUERY, page: 2 })).resolves.toEqual({
      data: [sample],
      page: 2,
      pages: 2,
      total: 7,
    });
    expect(new URL(calls[0]?.url ?? BASE).searchParams.get('_page')).toBe('2');
  });
});

describe('зміни', () => {
  it('createItem надсилає вправу без id, а повертає з id від сервера', async () => {
    const item = toNewExercise(draft);
    const { service, calls } = setup(() => json({ ...item, id: 'new-1' }, 201));
    await expect(service.createItem(item)).resolves.toMatchObject({ id: 'new-1' });
    expect(calls[0]).toMatchObject({ method: 'POST', contentType: 'application/json' });
    expect(calls[0]?.body).not.toContain('"id"');
  });

  it.each([
    ['лише змінене поле', { reps: 30 }, '{"reps":30}'],
    [
      'разом з рівнем - його ранг для сортування',
      { difficulty: 'beginner' },
      '{"difficulty":"beginner","difficultyRank":0}',
    ],
  ] as const)('updateItem надсилає %s', async (_label, patch, body) => {
    const { service, calls } = setup(() => json(sample));
    await service.updateItem('e1', patch);
    expect(calls[0]).toMatchObject({ method: 'PATCH', url: `${BASE}exercises/e1`, body });
  });

  it('deleteItem видаляє й коментарі; тіла запит не має', async () => {
    const { service, calls } = setup(() => json(sample));
    await service.deleteItem('e1');
    expect(calls[0]).toMatchObject({
      method: 'DELETE',
      url: `${BASE}exercises/e1?_dependent=comments`,
      body: null,
      contentType: null,
    });
  });
});

describe('помилки', () => {
  it('404 для однієї вправи - NotFoundError з її id', async () => {
    const { service } = setup(() => json({}, 404));
    for (const request of [
      service.getItem('x9'),
      service.updateItem('x9', { reps: 1 }),
      service.deleteItem('x9'),
    ]) {
      await expect(request).rejects.toThrow(new NotFoundError('x9'));
    }
  });

  it('код 500 - HttpError зі статусом', async () => {
    const { service } = setup(() => json({}, 500));
    const request = service.getItems();
    await expect(request).rejects.toBeInstanceOf(HttpError);
    await expect(request).rejects.toMatchObject({ status: 500 });
  });

  it("немає з'єднання - NetworkError, вихідна помилка в cause", async () => {
    const cause = new TypeError('Failed to fetch');
    const { service } = setup(() => {
      throw cause;
    });
    const request = service.getItems();
    await expect(request).rejects.toBeInstanceOf(NetworkError);
    await expect(request).rejects.toMatchObject({ cause });
  });

  it.each([
    ['тіло не JSON', () => new Response('<html>')],
    ["об'єкт не відповідає моделі", () => json({ id: 'e1' })],
  ])('некоректна відповідь - ParseError: %s', async (_label, reply) => {
    const { service } = setup(reply);
    await expect(service.getItem('e1')).rejects.toBeInstanceOf(ParseError);
    await expect(service.updateItem('e1', { reps: 1 })).rejects.toBeInstanceOf(ParseError);
  });

  it('скасування лишається AbortError, а не стає NetworkError', async () => {
    const { service } = setup(() => json([]));
    await expect(service.getItems(AbortSignal.abort())).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
