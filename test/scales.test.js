import { describe, it, expect, beforeEach } from 'vitest';
import { loadPage, $, choose, fields } from './page.js';
import { AGREEMENT, FREQUENCY, MENTAL_ITEMS, TIME_ITEMS } from '../src/scales.js';

beforeEach(() => loadPage());

describe('the generated scales', () => {
  it('makes one required group of 5 options per time-experience item, numbered from 17', () => {
    const rows = $('timeScale').querySelectorAll('fieldset.matrix-row');
    expect(rows).toHaveLength(6);
    expect(rows[0].querySelector('legend').textContent).toContain(`17. ${TIME_ITEMS[0]}`);
    expect(rows[5].querySelector('legend').textContent).toContain('22. ');
    TIME_ITEMS.forEach((_, i) => {
      const group = fields(`time_experience_${i + 1}`);
      expect(group.map((r) => r.value)).toEqual(AGREEMENT);
      expect(group.filter((r) => r.required)).toHaveLength(1);
    });
  });

  it('makes one required group of 5 options per mental-load item, numbered from 26', () => {
    const rows = $('mentalLoadScale').querySelectorAll('fieldset.matrix-row');
    expect(rows).toHaveLength(6);
    expect(rows[0].querySelector('legend').textContent).toContain(`26. ${MENTAL_ITEMS[0]}`);
    MENTAL_ITEMS.forEach((_, i) => {
      expect(fields(`mental_load_${i + 1}`).map((r) => r.value)).toEqual(FREQUENCY);
    });
  });

  it('makes life satisfaction a 0 to 10 row that marks the chosen number', () => {
    expect(fields('life_satisfaction').map((r) => r.value)).toEqual(
      Array.from({ length: 11 }, (_, i) => String(i))
    );
    expect(fields('life_satisfaction').filter((r) => r.required)).toHaveLength(1);

    choose('life_satisfaction', '7');
    const selected = [...document.querySelectorAll('.life-satisfaction-option.selected')];
    expect(selected.map((l) => l.textContent)).toEqual(['7']);

    choose('life_satisfaction', '3');
    expect(
      [...document.querySelectorAll('.life-satisfaction-option.selected')].map((l) => l.textContent)
    ).toEqual(['3']);
  });
});
