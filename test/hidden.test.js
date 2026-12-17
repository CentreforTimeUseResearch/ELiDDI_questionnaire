import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Bootstrap's display utilities (d-flex and the rest) are !important, so they beat
// the hidden attribute: an element marked hidden that carries one is always shown.
const html = readFileSync(join(import.meta.dirname, '..', 'index.html'), 'utf8');
const doc = new DOMParser().parseFromString(html, 'text/html');
const css = readFileSync(join(import.meta.dirname, '..', 'css', 'questionnaire.css'), 'utf8');

describe('hidden elements', () => {
  it('carry no Bootstrap display class that would show them anyway', () => {
    const offenders = [...doc.querySelectorAll('[hidden]')]
      .filter((el) => [...el.classList].some((c) => /^d(-[a-z]+)?-(?!none$)[a-z-]+$/.test(c)))
      .map((el) => el.id || el.outerHTML.slice(0, 60));
    expect(offenders).toEqual(['notice']);
  });

  it('the notice, the one that does, is kept hidden by our own rule', () => {
    expect(css).toMatch(/#notice\[hidden\]\s*\{\s*display:\s*none\s*!important/);
  });
});
