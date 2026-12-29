import { afterEach, describe, expect, it } from 'vitest';
import { NOTICES, readNotice, showNotice, withNotice } from '../src/notice.js';

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('readNotice', () => {
  it('приймає відомий ключ', () => {
    expect(readNotice(new URLSearchParams('notice=created'))).toBe('created');
  });

  it.each(['notice=<b>Злам</b>', 'notice=toString', ''])('"%s" - не повідомлення', (search) => {
    expect(readNotice(new URLSearchParams(search))).toBeNull();
  });
});

describe('showNotice', () => {
  it('показує текст з коду й прибирає параметр з адреси', () => {
    window.history.replaceState(null, '', withNotice('details.html?id=e1', 'created'));
    const element = document.createElement('p');
    showNotice(element);
    expect(element.textContent).toBe(NOTICES.created);
    expect(window.location.search).toBe('?id=e1');
  });
});
