// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildPolicy, hashInlineScripts } from '../../csp-plugin.js';

const API = 'http://localhost:3000';

describe('hashInlineScripts', () => {
  it('хеш відомого рядка', () => {
    // printf "alert('Hello, world.');" | openssl dgst -sha256 -binary | openssl base64
    expect(hashInlineScripts("<script>alert('Hello, world.');</script>")).toEqual([
      "'sha256-qznLcsROx4GACP2dm0UCKCzCG+HiZ1guq6ZZDob/Tng='",
    ]);
  });

  it('кілька скриптів - кілька хешів у порядку появи', () => {
    const [first, second] = hashInlineScripts('<script>a()</script><p></p><script>b()</script>');
    expect(first).not.toBe(second);
    expect(hashInlineScripts('<script>b()</script>')).toEqual([second]);
  });

  it('пробіл у тексті скрипту змінює хеш', () => {
    expect(hashInlineScripts('<script>a()</script>')).not.toEqual(
      hashInlineScripts('<script>a() </script>'),
    );
  });

  it('кінці рядків Windows хеш не змінюють: браузер теж бачить лише \\n', () => {
    expect(hashInlineScripts('<script>\r\na()\r\n</script>')).toEqual(
      hashInlineScripts('<script>\na()\n</script>'),
    );
  });

  it.each([
    ['сторінка без скриптів', '<p>Текст</p>'],
    ['модуль з файлу', '<script type="module" src="/assets/main.js"></script>'],
    ['структуровані дані', '<script type="application/ld+json">{}</script>'],
  ])('%s - хешів немає', (_label, html) => {
    expect(hashInlineScripts(html)).toEqual([]);
  });
});

describe('buildPolicy', () => {
  const policy = buildPolicy(["'sha256-abc='"], API);

  it.each([
    "default-src 'self'",
    "script-src 'self' 'sha256-abc='",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    `connect-src 'self' ${API}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ])('містить %s', (directive) => {
    expect(policy.split('; ')).toContain(directive);
  });

  it('без вбудованих скриптів дозволено лише власні файли', () => {
    expect(buildPolicy([], API).split('; ')).toContain("script-src 'self'");
  });

  it('не дозволяє довільного вбудованого коду й eval', () => {
    expect(policy).not.toContain('unsafe');
  });
});
