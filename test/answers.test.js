import { describe, it, expect, beforeEach } from 'vitest';
import { loadPage, $, choose, toggle, pick, type } from './page.js';
import { applyAnswers, collectAnswers } from '../src/answers.js';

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

describe('applyAnswers', () => {
  const reload = (saved) => {
    loadPage();
    applyAnswers($('questionnaireForm'), saved);
    return collectAnswers($('questionnaireForm'));
  };

  it('puts every kind of answer back so that collecting gives the same', () => {
    choose('gender', 'Woman');
    pick('nationality', 'Other');
    $('nationalityOther').value = 'Somewhere';
    $('age').value = '34';
    toggle('employment_status', 'Employed full-time');
    $('workHours').value = '30';
    choose('employment_sector', 'Public sector');
    choose('work_flexibility', document.querySelector('[name="work_flexibility"]').value);
    toggle('household', 'Partner / spouse');
    toggle('household', 'Child / children');
    choose('housing_status', 'Own');
    choose('mortgage', 'No');
    type('childrenCount', '2');
    const years = document.querySelectorAll('[name="children_ages_years[]"]');
    const months = document.querySelectorAll('[name="children_ages_months[]"]');
    years[0].value = '4';
    months[0].value = '6';
    years[1].value = '9';
    months[1].value = '0';
    choose('chronic_conditions', 'Yes, I do');
    $('chronicDetails').value = 'asthma';
    choose('time_experience_2', 'Agree');
    choose('life_satisfaction', '8');
    const saved = answers();

    expect(reload(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  it('reveals the follow-ups an answer asks for, and fills them', () => {
    reload({
      employment_status: ['Self-employed'],
      self_employment_type: ['Other'],
      self_employment_other: 'tutor',
      children_count: '3',
      'children_ages_years[]': ['1', '2', '3'],
      'children_ages_months[]': ['0', '0', '5'],
    });
    expect($('selfEmploymentDetails').hidden).toBe(false);
    expect($('selfEmploymentOther').value).toBe('tutor');
    expect($('childrenAgesWrap').hidden).toBe(false);
    expect(document.querySelectorAll('[name="children_ages_years[]"]')).toHaveLength(3);
    expect(document.querySelectorAll('[name="children_ages_months[]"]')[2].value).toBe('5');
  });

  it('puts back the care options and their Yes/No', () => {
    const saved = reload({
      childcare_provider: ['Other'],
      childcare_provider_other: 'neighbour',
      childcare_other_more_than_twice: 'Yes',
      adultcare_involved: 'No',
    });
    expect(saved.childcare_provider_other).toBe('neighbour');
    expect(saved.childcare_other_more_than_twice).toBe('Yes');
  });

  it('leaves alone what was not saved, and ignores a name the page does not have', () => {
    const saved = reload({ no_such_question: 'x', age: '40' });
    expect(saved).toEqual({ age: '40' });
  });
});
