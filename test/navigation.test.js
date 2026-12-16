import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadPage, $, field, fields, choose, toggle, fillSection } from './page.js';

const NEXT = { employment_status: 'Employed full-time', childcare_provider: 'Other' };
const PEOPLE = {
  household: 'Live alone',
  childcare_provider: 'Other',
  adultcare_involved: 'No',
};

let hooks;
let nav;
beforeEach(() => {
  hooks = { onContinue: vi.fn(), onScreenOut: vi.fn(), onSubmit: vi.fn() };
  nav = loadPage(hooks);
});

const next = () => $('nextBtn').click();
const section = () => nav.current();

// answer a section completely, as a person would, then press Continue
function answerSection(index) {
  fillSection(index, { ...NEXT, ...PEOPLE });
}

describe('sections', () => {
  it('has seven sections and starts on the first, with Back disabled', () => {
    expect(nav.panels).toHaveLength(7);
    expect(section()).toBe(0);
    expect($('backBtn').disabled).toBe(true);
    expect($('stepText').textContent).toBe('Section 1 of 7');
    expect($('submitBtn').hidden).toBe(true);
    expect($('nextBtn').hidden).toBe(false);
  });

  it('does not move on while a required answer is missing', () => {
    next();
    expect(section()).toBe(0);
    expect(hooks.onContinue).not.toHaveBeenCalled();
  });

  it('moves on when the section is complete, and reports the answers so far', () => {
    answerSection(0);
    next();
    expect(section()).toBe(1);
    expect($('stepText').textContent).toBe('Section 2 of 7');
    expect($('backBtn').disabled).toBe(false);
    expect(hooks.onContinue).toHaveBeenCalledTimes(1);
    const [answers, index] = hooks.onContinue.mock.calls[0];
    expect(index).toBe(1);
    expect(answers.employment_status).toEqual(['Employed full-time']);
  });

  it('checks only the section being left, not the ones not yet reached', () => {
    answerSection(0);
    next();
    // section 2 and later have required questions, none of which matter to section 1
    expect(section()).toBe(1);
  });

  it('goes back without checking anything, and keeps the answers', () => {
    answerSection(0);
    next();
    $('backBtn').click();
    expect(section()).toBe(0);
    expect(fields('employment_status').filter((c) => c.checked)).toHaveLength(1);
    expect(hooks.onContinue).toHaveBeenCalledTimes(1);
  });

  it('shows the progress as a share of the seven sections', () => {
    answerSection(0);
    next();
    expect($('progressBar').style.width).toBe(`${(2 / 7) * 100}%`);
    expect($('progressBar').parentElement.getAttribute('aria-valuenow')).toBe('29');
  });

  it('shows Submit instead of Continue on the last section', () => {
    nav.showSection(6);
    expect($('submitBtn').hidden).toBe(false);
    expect($('nextBtn').hidden).toBe(true);
    expect($('stepText').textContent).toBe('Section 7 of 7');
  });
});

describe('required answers that are required as a whole', () => {
  it('needs at least one employment answer', () => {
    fillSection(0);
    next();
    expect(section()).toBe(0);
    toggle('employment_status', 'Prefer not to say');
    next();
    expect(section()).toBe(1);
  });

  it('needs the self-employment type once self-employed is chosen', () => {
    fillSection(0, { employment_status: 'Self-employed' });
    next();
    expect(section()).toBe(0);
    toggle('self_employment_type', 'Business with employees');
    fillSection(0);
    next();
    expect(section()).toBe(1);
  });

  // childcare and adult care are asked in the last section, whose button is Submit
  it("needs a childcare provider, and each chosen provider's Yes/No", () => {
    nav.showSection(6);
    toggle('household', 'Live alone'); // asked in the first section
    expect(nav.panels[6].querySelector('#childcareProviders')).not.toBeNull();
    fillSection(6);
    $('submitBtn').click();
    expect(hooks.onSubmit).not.toHaveBeenCalled();
    toggle('childcare_provider', 'Other');
    $('submitBtn').click();
    expect(hooks.onSubmit).not.toHaveBeenCalled(); // the provider's text and Yes/No are missing
    fillSection(6, { household: 'Live alone', adultcare_involved: 'No' });
    $('submitBtn').click();
    expect(hooks.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('needs the adult-care choices once adult care is Yes', () => {
    nav.showSection(6);
    toggle('household', 'Live alone');
    fillSection(6, PEOPLE);
    choose('adultcare_involved', 'Yes');
    $('submitBtn').click();
    expect(hooks.onSubmit).not.toHaveBeenCalled();
    toggle('adultcare_recipient', field('adultcare_recipient').value);
    fillSection(6);
    toggle('adultcare_provider', field('adultcare_provider').value);
    fillSection(6);
    $('submitBtn').click();
    expect(hooks.onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('the "never had a paid job" screen-out', () => {
  function screenedOut() {
    fillSection(0, { employment_status: 'Not currently in paid employment' });
    choose('ever_worked', 'No');
  }

  it('shows the message, does not move on, and tells the page it happened', () => {
    screenedOut();
    fillSection(0);
    next();
    expect(section()).toBe(0);
    expect($('employmentIneligible').hidden).toBe(false);
    expect($('employmentIneligible').textContent).toContain('you are not eligible to take part');
    expect(hooks.onScreenOut).toHaveBeenCalledTimes(1);
    expect(hooks.onScreenOut.mock.calls[0][0].ever_worked).toBe('No');
    expect(hooks.onContinue).not.toHaveBeenCalled();
  });

  it('does not screen out someone who has had a paid job', () => {
    fillSection(0, { employment_status: 'Not currently in paid employment' });
    choose('ever_worked', 'Yes');
    fillSection(0);
    next();
    expect(section()).toBe(1);
    expect(hooks.onScreenOut).not.toHaveBeenCalled();
  });

  it('does not screen out someone with paid work who answers nothing about it', () => {
    answerSection(0);
    next();
    expect(hooks.onScreenOut).not.toHaveBeenCalled();
  });
});

describe('submitting', () => {
  function reachLastSection() {
    for (let i = 0; i < 6; i++) {
      answerSection(i);
      next();
      expect(section()).toBe(i + 1);
    }
  }

  it('walks through all seven sections and gives every answer to the submit hook', () => {
    reachLastSection();
    answerSection(6);
    $('submitBtn').click();

    expect(hooks.onSubmit).toHaveBeenCalledTimes(1);
    expect(hooks.onContinue).toHaveBeenCalledTimes(6);
    const answers = hooks.onSubmit.mock.calls[0][0];
    expect(answers.employment_status).toEqual(['Employed full-time']);
    expect(answers.household).toEqual(['Live alone']);
    expect(answers.time_experience_6).toBeDefined();
    expect(answers.mental_load_6).toBeDefined();
    expect(answers.life_satisfaction).toBe('0');
    expect(answers['children_ages_years[]']).toHaveLength(2);
    // the follow-ups that are not showing leave nothing behind
    expect(answers).not.toHaveProperty('mortgage');
    expect(answers).not.toHaveProperty('ever_worked');
  });

  it('shows the thank-you, locks the form and offers the diary link', () => {
    reachLastSection();
    answerSection(6);
    $('submitBtn').click();
    expect($('submitMessage').hidden).toBe(false);
    expect($('diaryLink').textContent).toBe('Continue to Time Diary');
    expect(
      [...$('questionnaireForm').querySelectorAll('input, select, button')].every((c) => c.disabled)
    ).toBe(true);
  });

  it('does not submit while the last section has a missing answer', () => {
    reachLastSection();
    $('submitBtn').click();
    expect(hooks.onSubmit).not.toHaveBeenCalled();
    expect($('submitMessage').hidden).toBe(true);
  });

  it('needs at least one answer to who lives in the household', () => {
    reachLastSection();
    answerSection(6);
    // the household question is asked in the first section; take the answer away
    fields('household').forEach((c) => (c.checked = false));
    $('submitBtn').click();
    expect(hooks.onSubmit).not.toHaveBeenCalled();
    toggle('household', 'Live alone');
    $('submitBtn').click();
    expect(hooks.onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('the page when it starts', () => {
  it('has no participant-ID gate and shows the first section', () => {
    expect($('idGate')).toBeNull();
    expect($('survey').hidden).toBe(false);
    expect(field('age')).not.toBeNull();
  });
});
