import { describe, it, expect, beforeEach } from 'vitest';
import { loadPage, $, field, fields, choose, toggle, pick, type } from './page.js';

beforeEach(() => loadPage());

const checked = (name) =>
  fields(name)
    .filter((f) => f.checked)
    .map((f) => f.value);

describe('other-text fields', () => {
  it('nationality "Other" shows a required text box, and choosing again clears it', () => {
    const other = $('nationalityOther');
    expect(other.hidden).toBe(true);
    expect(other.disabled).toBe(true);

    pick('nationality', 'Other');
    expect(other.hidden).toBe(false);
    expect(other.disabled).toBe(false);
    expect(other.required).toBe(true);

    other.value = 'Somewhere';
    pick('nationality', '');
    expect(other.hidden).toBe(true);
    expect(other.disabled).toBe(true);
    expect(other.value).toBe('');
  });

  it('education "Other" shows its text box', () => {
    pick('education', 'Other');
    expect($('educationOther').hidden).toBe(false);
    pick('education', '');
    expect($('educationOther').hidden).toBe(true);
  });

  it('gender "Other (describe)" enables its text, and another choice disables and clears it', () => {
    expect($('genderSelf').disabled).toBe(true);
    choose('gender', 'Other');
    expect($('genderSelf').disabled).toBe(false);
    $('genderSelf').value = 'x';
    choose('gender', fields('gender').find((g) => g.value !== 'Other').value);
    expect($('genderSelf').disabled).toBe(true);
    expect($('genderSelf').value).toBe('');
  });

  it('family structure "Other" enables its text', () => {
    choose('family_structure', 'Other');
    expect($('familyStructureOther').disabled).toBe(false);
    $('familyStructureOther').value = 'x';
    choose('family_structure', fields('family_structure')[0].value);
    expect($('familyStructureOther').disabled).toBe(true);
    expect($('familyStructureOther').value).toBe('');
  });

  it('chronic conditions: any "Yes…" answer shows the details box, "No" hides and clears it', () => {
    expect($('chronicDetailsWrap').hidden).toBe(true);
    choose('chronic_conditions', 'Yes, I do');
    expect($('chronicDetailsWrap').hidden).toBe(false);
    expect($('chronicDetails').disabled).toBe(false);
    $('chronicDetails').value = 'details';
    choose('chronic_conditions', 'Yes, both me and my child(ren) do');
    expect($('chronicDetailsWrap').hidden).toBe(false);
    expect($('chronicDetails').value).toBe('details');
    choose('chronic_conditions', 'No');
    expect($('chronicDetailsWrap').hidden).toBe(true);
    expect($('chronicDetails').disabled).toBe(true);
    expect($('chronicDetails').value).toBe('');
    choose('chronic_conditions', 'Prefer not to say');
    expect($('chronicDetailsWrap').hidden).toBe(true);
  });
});

describe('housing (the follow-ups are disabled when not showing)', () => {
  it('only owners can answer the mortgage question, and it is cleared when they move away', () => {
    expect(fields('mortgage').every((m) => m.disabled)).toBe(true);
    choose('housing_status', 'Own');
    expect(fields('mortgage').every((m) => !m.disabled)).toBe(true);
    choose('mortgage', 'Yes');
    choose('housing_status', 'Rent');
    expect(fields('mortgage').every((m) => m.disabled && !m.checked)).toBe(true);
  });

  it('the "Other" housing text is enabled only for Other, and cleared after', () => {
    expect($('housingOther').disabled).toBe(true);
    choose('housing_status', 'Other');
    expect($('housingOther').disabled).toBe(false);
    $('housingOther').value = 'caravan';
    choose('housing_status', 'Rent');
    expect($('housingOther').disabled).toBe(true);
    expect($('housingOther').value).toBe('');
  });
});

describe('the children', () => {
  it('shows a Years and Months pair for each child, from 0 to 30', () => {
    expect($('childrenAgesWrap').hidden).toBe(true);
    type('childrenCount', '3');
    expect($('childrenAgesWrap').hidden).toBe(false);
    expect(fields('children_ages_years[]')).toHaveLength(3);
    expect(fields('children_ages_months[]')).toHaveLength(3);
    expect(fields('children_ages_years[]').every((f) => f.required)).toBe(true);

    type('childrenCount', '0');
    expect($('childrenAgesWrap').hidden).toBe(true);
    expect(fields('children_ages_years[]')).toHaveLength(0);

    type('childrenCount', '99');
    expect(fields('children_ages_years[]')).toHaveLength(30);
  });

  it('keeps the ages already typed when the number of children changes', () => {
    type('childrenCount', '2');
    fields('children_ages_years[]')[0].value = '4';
    fields('children_ages_months[]')[0].value = '6';
    fields('children_ages_years[]')[1].value = '9';

    type('childrenCount', '3');
    expect(fields('children_ages_years[]').map((f) => f.value)).toEqual(['4', '9', '']);
    expect(fields('children_ages_months[]').map((f) => f.value)).toEqual(['6', '', '']);

    type('childrenCount', '1');
    expect(fields('children_ages_years[]').map((f) => f.value)).toEqual(['4']);
  });
});

describe('employment', () => {
  const detail = (id) => $(id);

  it('shows nothing extra until something is chosen', () => {
    expect(detail('q6WorkDetails').hidden).toBe(true);
    expect(detail('q7WorkArrangements').hidden).toBe(true);
    expect($('workHours').disabled).toBe(true);
    expect($('unemployedDetails').hidden).toBe(true);
    expect($('selfEmploymentDetails').hidden).toBe(true);
  });

  it.each(['Employed full-time', 'Employed part-time', 'Parental / maternity leave'])(
    '%s asks for hours, sector and the work arrangements',
    (status) => {
      toggle('employment_status', status);
      expect(detail('q6WorkDetails').hidden).toBe(false);
      expect(detail('q7WorkArrangements').hidden).toBe(false);
      expect($('workHours').required).toBe(true);
      expect($('workHours').disabled).toBe(false);
      expect($('employmentSectorWrap').hidden).toBe(false);
      expect(fields('employment_sector').every((f) => f.required && !f.disabled)).toBe(true);
      expect(fields('work_flexibility').every((f) => f.required && !f.disabled)).toBe(true);
      expect(fields('work_interruptions').every((f) => !f.required && !f.disabled)).toBe(true);
      expect($('selfEmploymentDetails').hidden).toBe(true);
    }
  );

  it('self-employed asks for the type, but not for a sector', () => {
    toggle('employment_status', 'Self-employed');
    expect($('selfEmploymentDetails').hidden).toBe(false);
    expect(fields('self_employment_type').every((f) => !f.disabled)).toBe(true);
    expect($('employmentSectorWrap').hidden).toBe(true);
    expect(detail('q6WorkDetails').hidden).toBe(false);

    toggle('self_employment_type', 'Other');
    expect($('selfEmploymentOther').hidden).toBe(false);
    expect($('selfEmploymentOther').required).toBe(true);
    toggle('self_employment_type', 'Other', false);
    expect($('selfEmploymentOther').hidden).toBe(true);
    expect($('selfEmploymentOther').value).toBe('');
  });

  it('"Other" employment shows a required text box', () => {
    toggle('employment_status', 'Other');
    expect($('employmentOther').hidden).toBe(false);
    expect($('employmentOther').required).toBe(true);
    toggle('employment_status', 'Other', false);
    expect($('employmentOther').hidden).toBe(true);
  });

  it('removing paid work hides and clears what depended on it', () => {
    toggle('employment_status', 'Employed full-time');
    $('workHours').value = '30';
    choose('employment_sector', 'Public sector');
    toggle('employment_status', 'Employed full-time', false);
    expect($('workHours').value).toBe('');
    expect($('workHours').disabled).toBe(true);
    expect(checked('employment_sector')).toEqual([]);
    expect(detail('q6WorkDetails').hidden).toBe(true);
  });

  it('"Not currently in paid employment" stands alone and asks the unemployed questions', () => {
    toggle('employment_status', 'Employed part-time');
    toggle('employment_status', 'Not currently in paid employment');
    expect(checked('employment_status')).toEqual(['Not currently in paid employment']);
    expect($('unemployedDetails').hidden).toBe(false);
    expect($('unemployedDuration').required).toBe(true);
    expect(fields('ever_worked').every((f) => f.required && !f.disabled)).toBe(true);
    expect(fields('wants_job').every((f) => f.required && !f.disabled)).toBe(true);
    expect(detail('q6WorkDetails').hidden).toBe(true);

    // choosing a paid job again takes it off
    toggle('employment_status', 'Employed full-time');
    expect(checked('employment_status')).toEqual(['Employed full-time']);
    expect($('unemployedDetails').hidden).toBe(true);
  });

  it('"Prefer not to say" stands alone', () => {
    toggle('employment_status', 'Employed full-time');
    toggle('employment_status', 'Prefer not to say');
    expect(checked('employment_status')).toEqual(['Prefer not to say']);
    toggle('employment_status', 'Self-employed');
    expect(checked('employment_status')).toEqual(['Self-employed']);
  });

  it('wanting a job asks what stops them, and "Other reason" asks for text', () => {
    toggle('employment_status', 'Not currently in paid employment');
    expect($('jobBarrierWrap').hidden).toBe(true);
    choose('wants_job', 'Yes');
    expect($('jobBarrierWrap').hidden).toBe(false);
    expect($('jobBarrier').required).toBe(true);

    pick('jobBarrier', 'Other reason');
    expect($('jobBarrierOther').hidden).toBe(false);
    expect($('jobBarrierOther').required).toBe(true);
    $('jobBarrierOther').value = 'x';

    choose('wants_job', 'No');
    expect($('jobBarrierWrap').hidden).toBe(true);
    expect($('jobBarrier').value).toBe('');
    expect($('jobBarrierOther').value).toBe('');
    expect($('jobBarrierOther').hidden).toBe(true);
  });

  it('never having had a paid job shows the screen-out message and no wants-a-job question', () => {
    toggle('employment_status', 'Not currently in paid employment');
    choose('ever_worked', 'Yes');
    expect($('employmentIneligible').hidden).toBe(true);

    choose('ever_worked', 'No');
    expect($('employmentIneligible').hidden).toBe(false);
    expect(fields('wants_job').every((f) => f.disabled && !f.required)).toBe(true);

    choose('ever_worked', 'Yes');
    expect($('employmentIneligible').hidden).toBe(true);
    expect(fields('wants_job').every((f) => !f.disabled && f.required)).toBe(true);
  });
});

describe('care providers', () => {
  const childcare = () => fields('childcare_provider');
  const followupOf = (box) => box.closest('.care-option').querySelector('.care-followup');

  it('shows a Yes/No follow-up under each chosen provider, and hides and clears it again', () => {
    const grandparents = childcare()[1];
    const followup = followupOf(grandparents);
    expect(followup.hidden).toBe(true);
    expect([...followup.querySelectorAll('input')].every((i) => i.disabled)).toBe(true);

    toggle('childcare_provider', grandparents.value);
    expect(followup.hidden).toBe(false);
    const radios = [...followup.querySelectorAll('input[type="radio"]')];
    expect(radios.every((r) => !r.disabled && r.required)).toBe(true);
    radios[0].checked = true;

    toggle('childcare_provider', grandparents.value, false);
    expect(followup.hidden).toBe(true);
    expect(radios.every((r) => r.disabled && !r.checked)).toBe(true);
  });

  it('"Other" provider needs a text and a Yes/No', () => {
    toggle('childcare_provider', 'Other');
    expect(field('childcare_provider_other').required).toBe(true);
    expect(field('childcare_provider_other').disabled).toBe(false);
    field('childcare_provider_other').value = 'neighbour';
    toggle('childcare_provider', 'Other', false);
    expect(field('childcare_provider_other').value).toBe('');
    expect(field('childcare_provider_other').required).toBe(false);
  });

  it('"No other provider" excludes the others and the others exclude it', () => {
    const none = $('childcareNoOtherProvider');
    toggle('childcare_provider', childcare()[0].value);
    toggle('childcare_provider', childcare()[1].value);
    none.checked = true;
    none.dispatchEvent(new Event('change', { bubbles: true }));
    expect(checked('childcare_provider')).toEqual([none.value]);

    toggle('childcare_provider', childcare()[0].value);
    expect(none.checked).toBe(false);
    expect(checked('childcare_provider')).toEqual([childcare()[0].value]);
  });

  it('adult care questions only show for a Yes, and a No clears them', () => {
    expect($('adultCareFollowUps').hidden).toBe(true);
    expect(fields('adultcare_recipient').every((c) => c.disabled)).toBe(true);

    choose('adultcare_involved', 'Yes');
    expect($('adultCareFollowUps').hidden).toBe(false);
    expect(fields('adultcare_recipient').every((c) => !c.disabled)).toBe(true);
    toggle('adultcare_recipient', fields('adultcare_recipient')[0].value);
    const recipient = followupOf(fields('adultcare_recipient')[0]);
    expect(recipient.hidden).toBe(false);

    choose('adultcare_involved', 'No');
    expect($('adultCareFollowUps').hidden).toBe(true);
    expect(fields('adultcare_recipient').every((c) => c.disabled && !c.checked)).toBe(true);
    expect(recipient.hidden).toBe(true);
  });
});

describe('exclusive options', () => {
  it('"I live alone" excludes the other household members and vice versa', () => {
    toggle('household', 'Partner / spouse');
    toggle('household', 'Child / children');
    toggle('household', 'Live alone');
    expect(checked('household')).toEqual(['Live alone']);
    toggle('household', 'Parent(s)');
    expect(checked('household')).toEqual(['Parent(s)']);
  });
});
