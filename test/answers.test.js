import { describe, it, expect, beforeEach } from 'vitest';
import { loadPage, $, choose, toggle, pick, type } from './page.js';
import { collectAnswers } from '../src/answers.js';

beforeEach(() => loadPage());
const answers = () => collectAnswers($('questionnaireForm'));

describe('collectAnswers', () => {
  it('has nothing for an untouched form', () => {
    expect(answers()).toEqual({});
  });

  it("keys each answer by the prototype's field name", () => {
    choose('gender', 'Woman');
    pick('nationality', 'Other');
    $('nationalityOther').value = 'Somewhere';
    $('age').value = '34';
    expect(answers()).toMatchObject({
      gender: 'Woman',
      nationality: 'Other',
      nationality_other: 'Somewhere',
      age: '34',
    });
  });

  it('lists checkbox answers in page order', () => {
    toggle('household', 'Child / children');
    toggle('household', 'Partner / spouse');
    expect(answers().household).toEqual(['Partner / spouse', 'Child / children']);
  });

  it("lists the children's ages, one entry per child, years and months apart", () => {
    type('childrenCount', '2');
    const years = document.querySelectorAll('[name="children_ages_years[]"]');
    const months = document.querySelectorAll('[name="children_ages_months[]"]');
    years[0].value = '4';
    months[0].value = '0';
    years[1].value = '9';
    months[1].value = '11';
    expect(answers()['children_ages_years[]']).toEqual(['4', '9']);
    expect(answers()['children_ages_months[]']).toEqual(['0', '11']);
    expect(answers().children_count).toBe('2');
  });

  it('leaves out a follow-up that is not showing, even if it once had an answer', () => {
    choose('housing_status', 'Own');
    choose('mortgage', 'Yes');
    expect(answers().mortgage).toBe('Yes');
    choose('housing_status', 'Rent');
    expect(answers()).not.toHaveProperty('mortgage');
    expect(answers().housing_status).toBe('Rent');
  });

  it('keeps a "0" answer', () => {
    $('sleepWeekday');
    document.querySelector('[name="sleep_weekday"]').value = '0';
    expect(answers().sleep_weekday).toBe('0');
  });

  it('is plain data that survives being sent as JSON', () => {
    toggle('household', 'Live alone');
    const data = answers();
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });
});
