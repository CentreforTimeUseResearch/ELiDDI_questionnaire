import { describe, it, expect, beforeEach, vi } from 'vitest';
import { startApp } from '../src/app.js';
import { TOKEN_KEY } from '../src/token.js';
import { mountPage, $, field, fields, choose, toggle, fillSection } from './page.js';
import { fakeBackend } from './fake-backend.js';

const settings = {
  backendUrl: 'https://diary.example.org',
  experimentID: 'mumtime',
  diaryUrl: 'https://org.github.io/ELiDDI/',
};

let storage;
let history;
function env({ hash = '#token=tok', stored } = {}) {
  const store = new Map(stored ? [[TOKEN_KEY, stored]] : []);
  storage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
    has: (k) => store.has(k),
  };
  history = { state: null, replaceState: vi.fn() };
  return { storage, history, location: { hash, pathname: '/q/', search: '' } };
}

async function open(backend, options) {
  mountPage();
  return startApp({ doc: document, settings, fetchFn: backend.fetchFn, ...env(options) });
}

const gateTitle = () => $('gateTitle').textContent;
const formShown = () => !$('survey').hidden;
const next = () => $('nextBtn').click();
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

// answer the first section completely
const FIRST = { employment_status: 'Employed full-time', household: 'Live alone' };

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('opening the page', () => {
  it('with no token shows a page asking to open it from the diary, and calls nothing', async () => {
    const backend = fakeBackend();
    await open(backend, { hash: '' });
    expect(formShown()).toBe(false);
    expect(gateTitle()).toBe('Please open the questionnaire from your diary');
    expect($('gateDiaryLink').hidden).toBe(false);
    expect($('gateDiaryLink').getAttribute('href')).toBe(settings.diaryUrl);
    expect(backend.fetchFn).not.toHaveBeenCalled();
  });

  it('takes the token out of the address at once and keeps it only for the tab', async () => {
    const backend = fakeBackend();
    await open(backend, { hash: '#token=secret' });
    expect(history.replaceState).toHaveBeenCalledWith(null, '', '/q/');
    expect(storage.has(TOKEN_KEY)).toBe(true);
    expect(backend.calls[0].token).toBe('Bearer secret');
    expect(document.body.innerHTML).not.toContain('secret');
  });

  it('after a reload uses the stored token', async () => {
    const backend = fakeBackend();
    await open(backend, { hash: '', stored: 'kept' });
    expect(backend.calls[0].token).toBe('Bearer kept');
    expect(formShown()).toBe(true);
  });

  it('shows the first section for a questionnaire not started', async () => {
    await open(fakeBackend());
    expect(formShown()).toBe(true);
    expect($('stepText').textContent).toBe('Section 1 of 7');
  });

  it('resumes at the saved section with the answers filled in', async () => {
    const backend = fakeBackend({
      state: 'in progress',
      section: 2,
      answers: {
        gender: 'Woman',
        age: '34',
        employment_status: ['Employed full-time'],
        work_hours: '30',
        children_count: '2',
        'children_ages_years[]': ['4', '9'],
        'children_ages_months[]': ['6', '0'],
      },
    });
    await open(backend);

    expect($('stepText').textContent).toBe('Section 3 of 7');
    expect(field('gender', 'Woman').checked).toBe(true);
    expect($('age').value).toBe('34');
    expect($('workHours').value).toBe('30');
    expect(fields('children_ages_years[]').map((f) => f.value)).toEqual(['4', '9']);
    expect(fields('children_ages_months[]').map((f) => f.value)).toEqual(['6', '0']);
  });

  it('keeps a saved section that is out of range inside the seven', async () => {
    await open(fakeBackend({ state: 'in progress', section: 99, answers: {} }));
    expect($('stepText').textContent).toBe('Section 7 of 7');
  });

  it('says a submitted questionnaire is done and offers the diary, with no form', async () => {
    await open(fakeBackend({ state: 'submitted' }));
    expect(formShown()).toBe(false);
    expect(gateTitle()).toBe('Questionnaire completed');
    expect($('gateDiaryLink').hidden).toBe(false);
    expect($('gateDiaryLink').textContent).toBe('Continue to Time Diary');
  });

  it('tells an ineligible Respondent they cannot take part, with no form and no diary link', async () => {
    await open(fakeBackend({ state: 'ineligible' }));
    expect(formShown()).toBe(false);
    expect($('gateText').textContent).toContain('cannot take part');
    expect($('gateDiaryLink').hidden).toBe(true);
  });

  it('asks to log in again when the login is refused, and forgets the token', async () => {
    const backend = fakeBackend();
    backend.failNext(401);
    await open(backend, { stored: 'old', hash: '' });
    expect(gateTitle()).toBe('Your login has ended');
    expect($('gateDiaryLink').hidden).toBe(false);
    expect(storage.has(TOKEN_KEY)).toBe(false);
  });

  it('stays blocked with Try again when the backend cannot be reached', async () => {
    const backend = fakeBackend();
    backend.failNext('network');
    await open(backend);
    expect(formShown()).toBe(false);
    expect(gateTitle()).toBe('We could not load your questionnaire');
    expect($('gateRetry').hidden).toBe(false);

    $('gateRetry').click();
    await tick();
    expect(formShown()).toBe(true);
  });

  it('stays blocked on a server error too', async () => {
    const backend = fakeBackend();
    backend.failNext(503);
    await open(backend);
    expect(formShown()).toBe(false);
    expect($('gateRetry').hidden).toBe(false);
  });
});

describe('saving drafts', () => {
  it('saves the section reached and every answer at each Continue', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    next();
    await tick();

    expect(backend.drafts()).toHaveLength(1);
    const body = backend.drafts()[0].body;
    expect(body.section).toBe(1);
    expect(body.state).toBe('in progress');
    expect(body.answers.employment_status).toEqual(['Employed full-time']);
    expect(backend.drafts()[0].token).toBe('Bearer tok');
  });

  it('does not save when the section is not complete', async () => {
    const backend = fakeBackend();
    await open(backend);
    next();
    await tick();
    expect(backend.drafts()).toHaveLength(0);
  });

  it('a reload resumes what was saved', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    next();
    await tick();

    await open(backend, { hash: '', stored: 'tok' });
    expect($('stepText').textContent).toBe('Section 2 of 7');
    expect(fields('employment_status').filter((c) => c.checked)).toHaveLength(1);
  });

  it('shows a network error with Try again, keeps the answers, and a retry saves them', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    backend.failNext('network');
    next();
    await tick();

    expect($('notice').hidden).toBe(false);
    expect($('noticeText').textContent).toContain('could not save your answers');
    expect(field('employment_status', 'Employed full-time').checked).toBe(true);
    expect(backend.record.state).toBe('not started');

    $('noticeRetry').click();
    await tick();
    expect($('notice').hidden).toBe(true);
    expect(backend.record.state).toBe('in progress');
    expect(backend.record.answers.employment_status).toEqual(['Employed full-time']);
  });

  it('saves a server error the same way', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    backend.failNext(500);
    next();
    await tick();
    expect($('notice').hidden).toBe(false);
  });

  it('says so when the answers are too large to save', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    backend.failNext(413);
    next();
    await tick();
    expect($('noticeText').textContent).toContain('too large');
  });

  it('saves one draft after another, never two at once', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    next();
    fillSection(1);
    next();
    await tick();
    await tick();
    expect(backend.drafts().map((d) => d.body.section)).toEqual([1, 2]);
  });

  it('asks to log in again when a save is refused for the login', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    backend.failNext(401);
    next();
    await tick();
    expect(gateTitle()).toBe('Your login has ended');
  });

  it('shows the finished page when the backend says it was already submitted', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, FIRST);
    backend.record.state = 'submitted'; // submitted from another tab
    next();
    await tick();
    await tick();
    expect(gateTitle()).toBe('Questionnaire completed');
  });
});

describe('the screen-out', () => {
  it('saves what was answered with the state ineligible', async () => {
    const backend = fakeBackend();
    await open(backend);
    fillSection(0, {
      employment_status: 'Not currently in paid employment',
      household: 'Live alone',
    });
    choose('ever_worked', 'No');
    fillSection(0);
    next();
    await tick();

    expect(backend.drafts()).toHaveLength(1);
    expect(backend.drafts()[0].body.state).toBe('ineligible');
    expect(backend.drafts()[0].body.answers.ever_worked).toBe('No');
    expect($('employmentIneligible').hidden).toBe(false);
    expect($('stepText').textContent).toBe('Section 1 of 7');
  });
});

describe('submitting', () => {
  async function toLastSection(backend) {
    await open(backend);
    for (let i = 0; i < 6; i++) {
      fillSection(i, { ...FIRST, childcare_provider: 'Other', adultcare_involved: 'No' });
      next();
    }
    await tick();
    fillSection(6, { childcare_provider: 'Other', adultcare_involved: 'No' });
    toggle('household', 'Live alone');
  }

  it('sends the final answers, then shows the thank-you and the way back to the diary', async () => {
    const backend = fakeBackend();
    await toLastSection(backend);
    $('submitBtn').click();
    await tick();

    const post = backend.calls.find((c) => c.method === 'POST');
    expect(post.url).toBe('https://diary.example.org/questionnaire/mumtime/submit');
    expect(post.body.answers.household).toEqual(['Live alone']);
    expect(post.body.answers.life_satisfaction).toBeDefined();
    expect(backend.record.state).toBe('submitted');
    expect(formShown()).toBe(false);
    expect(gateTitle()).toBe('Questionnaire completed');
    expect($('gateDiaryLink').getAttribute('href')).toBe(settings.diaryUrl);
    expect($('gateDiaryLink').textContent).toBe('Continue to Time Diary');
  });

  it('shows a network error with Try again, keeps the form, and a retry submits', async () => {
    const backend = fakeBackend();
    await toLastSection(backend);
    backend.failNext('network');
    $('submitBtn').click();
    await tick();

    expect(formShown()).toBe(true);
    expect($('noticeText').textContent).toContain('could not send your questionnaire');
    expect(backend.record.state).not.toBe('submitted');

    $('noticeRetry').click();
    await tick();
    expect(backend.record.state).toBe('submitted');
    expect(gateTitle()).toBe('Questionnaire completed');
  });

  it('nothing is lost when the submit fails: the answers are still on the page', async () => {
    const backend = fakeBackend();
    await toLastSection(backend);
    backend.failNext(500);
    $('submitBtn').click();
    await tick();
    expect(field('life_satisfaction', '0').checked).toBe(true);
    expect(field('household', 'Live alone').checked).toBe(true);
  });

  it('a submitted questionnaire cannot be changed: a late draft is answered by the finished page', async () => {
    const backend = fakeBackend();
    await toLastSection(backend);
    backend.record.state = 'submitted';
    fillSection(5);
    $('backBtn').click();
    next();
    await tick();
    await tick();
    expect(gateTitle()).toBe('Questionnaire completed');
  });

  it('a Respondent found ineligible cannot submit: the page says so', async () => {
    const backend = fakeBackend();
    await toLastSection(backend);
    backend.record.state = 'ineligible';
    $('submitBtn').click();
    await tick();
    await tick();
    expect($('gateText').textContent).toContain('cannot take part');
  });
});
