import { describe, it, expect } from 'vitest';
import { loadPage } from './page.js';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

describe('the page', () => {
  it('loads nothing from another site at run time', () => {
    const urls = [...html.matchAll(/(?:src|href)="(https?:)?\/\/[^"]*"/g)].map((m) => m[0]);
    expect(urls).toEqual([]);
    const css =
      readFileSync(join(root, 'css', 'questionnaire.css'), 'utf8') +
      readFileSync(join(root, 'css', 'style.css'), 'utf8');
    expect(css).not.toMatch(/@import|url\(\s*['"]?https?:/);
  });

  it('uses only files in the repository', () => {
    const local = [...html.matchAll(/(?:src|href)="((?!#)[^":]*)"/g)].map((m) => m[1]);
    for (const path of local) {
      expect(() => readFileSync(join(root, path)), path).not.toThrow();
    }
    expect(readdirSync(join(root, 'vendor', 'bootstrap'))).toContain('bootstrap.min.css');
  });

  it('is a responsive page', () => {
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
    expect(html).toContain('<html lang="en">');
  });

  it('has the seven sections', () => {
    expect(
      [...html.matchAll(/class="section-panel[^"]*" data-section="(\d)"/g)].map((m) => m[1])
    ).toEqual(['0', '1', '2', '3', '4', '5', '6']);
  });

  it('keeps every field name of the prototype (84 names, plus the two scales and life satisfaction)', () => {
    const names = new Set(
      [...html.matchAll(/<(?:input|select|textarea)\b[^>]*\bname="([^"]+)"/g)].map((m) => m[1])
    );
    expect(names.size).toBe(84);
    for (const name of [
      'employment_status',
      'ever_worked',

      'household',
      'work_family_balance',
      'responsibility_household_pet_care',
    ]) {
      expect(names.has(name), name).toBe(true);
    }
  });

  it('has every question inside one of the seven sections, none left showing on every page', () => {
    loadPage();
    const form = document.getElementById('questionnaireForm');
    const loose = [...form.querySelectorAll('input, select, textarea')].filter(
      (control) => !control.closest('.section-panel')
    );
    expect(loose.map((c) => c.name)).toEqual([]);
    expect([...form.children].filter((c) => c.classList.contains('question-block'))).toEqual([]);
    // the children's and household responsibilities (questions 33 and 34) belong to the last section
    expect(
      document.querySelectorAll('.section-panel')[6].querySelectorAll('.responsibility-table')
    ).toHaveLength(2);
  });
});
