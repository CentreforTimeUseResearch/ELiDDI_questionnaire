// The questionnaire page as a test sees it: the real index.html body in jsdom,
// started the way a browser starts it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { start } from '../src/page.js';

const html = readFileSync(join(import.meta.dirname, '..', 'index.html'), 'utf8');
const body = html.match(/<body>([\s\S]*)<\/body>/)[1].replace(/<script[\s\S]*?<\/script>/g, '');

// the page's markup in the document, not started
export function mountPage() {
  document.body.innerHTML = body;
}

export function loadPage(hooks) {
  mountPage();
  return start(document, hooks);
}

export const $ = (id) => document.getElementById(id);
export const field = (name, value) =>
  document.querySelector(`[name="${name}"]${value === undefined ? '' : `[value="${value}"]`}`);
export const fields = (name) => [...document.querySelectorAll(`[name="${name}"]`)];

// act on a control the way a person does, so its change handlers run
export function choose(name, value) {
  const control = field(name, value);
  control.checked = true;
  control.dispatchEvent(new Event('change', { bubbles: true }));
  return control;
}
export function toggle(name, value, on = true) {
  const control = field(name, value);
  control.checked = on;
  control.dispatchEvent(new Event('change', { bubbles: true }));
  return control;
}
export function pick(id, value) {
  const control = $(id);
  control.value = value;
  control.dispatchEvent(new Event('change', { bubbles: true }));
  return control;
}
export function type(id, value) {
  const control = $(id);
  control.value = value;
  control.dispatchEvent(new Event('input', { bubbles: true }));
  return control;
}

// Fill in whatever is required in a section, the way a person who answers
// everything would: repeats until nothing new is asked (an answer can reveal
// follow-ups). Pass explicit choices (e.g. { employment_status: 'Self-employed' })
// for checkbox groups, which are required as a whole.
export function fillSection(index, chosen = {}) {
  const panel = document.querySelectorAll('.section-panel')[index];
  for (const [name, value] of Object.entries(chosen)) {
    if (panel.querySelector(`[name="${name}"]`)) toggle(name, value);
  }
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    const controls = [...panel.querySelectorAll('input, select, textarea')].filter(
      (c) => !c.disabled
    );
    for (const control of controls) {
      if (!control.required) continue;
      const set = (fn) => {
        fn();
        changed = true;
      };
      if (control.type === 'radio') {
        const group = [...panel.querySelectorAll(`input[name="${control.name}"]`)];
        if (!group.some((r) => r.checked)) set(() => choose(control.name, group[0].value));
      } else if (control.type === 'checkbox') {
        continue;
      } else if (control.tagName === 'SELECT') {
        if (control.value === '') {
          set(() => pick(control.id, [...control.options].find((o) => o.value !== '').value));
        }
      } else if (control.value === '') {
        set(() => {
          control.value =
            control.id === 'childrenCount'
              ? '2'
              : control.type === 'number'
                ? control.min || '1'
                : 'x';
          control.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }
    }
    // a children count reveals one row of ages per child
    if (panel.contains($('childrenCount')) && $('childrenCount').value === '') {
      type('childrenCount', '2');
      changed = true;
    }
    if (!changed) break;
  }
}
