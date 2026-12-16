// The questionnaire app: takes the login token from the address, asks the
// backend where the Respondent is, shows the form (resumed at the saved
// section) or what to show instead, saves a draft at each Continue and
// submits at the end. ELiDDI ADR 0012, Decisions 3, 4 and 6.
import { start } from './page.js';
import { createApi } from './api.js';
import { applyAnswers, collectAnswers } from './answers.js';
import { forgetToken, takeToken } from './token.js';
import { MESSAGES } from './messages.js';

export async function startApp({
  doc = document,
  settings,
  storage = sessionStorage,
  location = window.location,
  history = window.history,
  fetchFn,
}) {
  const $ = (id) => doc.getElementById(id);
  const gate = {
    panel: $('gatePanel'),
    title: $('gateTitle'),
    text: $('gateText'),
    retry: $('gateRetry'),
    diary: $('gateDiaryLink'),
  };
  const survey = $('survey');
  const form = $('questionnaireForm');
  const notice = { box: $('notice'), text: $('noticeText'), retry: $('noticeRetry') };
  const lastSection = doc.querySelectorAll('.section-panel').length - 1;

  // the token first of all, so it never stays in the address bar
  const token = takeToken({ location, history, storage });
  gate.diary.href = settings.diaryUrl;

  // what is shown instead of the questionnaire
  let onGateRetry = null;
  function showGate(message, { retry = null, diary = false } = {}) {
    survey.hidden = true;
    gate.panel.hidden = false;
    gate.title.textContent = message.title;
    gate.text.textContent = message.text;
    gate.retry.hidden = retry === null;
    gate.retry.textContent = message.retry ?? MESSAGES.retry;
    onGateRetry = retry;
    gate.diary.hidden = !diary;
    gate.diary.textContent = message.diary ?? '';
  }
  gate.retry.addEventListener('click', () => onGateRetry?.());

  // a message above the form, with Try again; the answers stay on the page
  let onNoticeRetry = null;
  function showNotice(text, retry) {
    notice.text.textContent = text;
    onNoticeRetry = retry;
    notice.box.hidden = false;
  }
  const clearNotice = () => {
    notice.box.hidden = true;
    onNoticeRetry = null;
  };
  notice.retry.addEventListener('click', () => onNoticeRetry?.());

  if (!token) {
    showGate(MESSAGES.noToken, { diary: true });
    return { token: null };
  }

  const api = createApi({
    backendUrl: settings.backendUrl,
    experimentID: settings.experimentID,
    getToken: () => token,
    fetchFn,
  });

  // The login is over or was never valid for this study: forget it
  function expired() {
    forgetToken(storage);
    showGate(MESSAGES.expired, { diary: true });
  }

  // Saves go one after another, so an older draft can never overwrite a newer one
  let queue = Promise.resolve();
  const enqueue = (task) => (queue = queue.then(task, task));

  const saveDraft = (payload) =>
    enqueue(async () => {
      const result = await api.saveDraft(payload);
      if (result.ok) {
        clearNotice();
      } else if (result.reason === 'unauthorized') {
        expired();
      } else if (result.reason === 'conflict') {
        await load(); // already submitted somewhere else: show where things stand
      } else {
        showNotice(result.reason === 'too-large' ? MESSAGES.tooLarge : MESSAGES.saveFailed, () =>
          saveDraft({ ...payload, section: nav.current(), answers: collectAnswers(form) })
        );
      }
    });

  const submit = () =>
    enqueue(async () => {
      const result = await api.submit(collectAnswers(form));
      if (result.ok) {
        clearNotice();
        showGate(MESSAGES.submitted, { diary: true });
      } else if (result.reason === 'unauthorized') {
        expired();
      } else if (result.reason === 'conflict') {
        await load();
      } else {
        showNotice(
          result.reason === 'too-large' ? MESSAGES.tooLarge : MESSAGES.submitFailed,
          submit
        );
      }
    });

  const nav = start(doc, {
    // the section just reached and everything answered so far
    onContinue: (answers, index) => saveDraft({ section: index, answers, state: 'in progress' }),
    // not eligible: what was answered is saved and the state says so
    onScreenOut: (answers, index) => saveDraft({ section: index, answers, state: 'ineligible' }),
    onSubmit: () => submit(),
  });

  // Where the Respondent is: show the form at the saved section, or what to show instead
  async function load() {
    showGate(MESSAGES.loading);
    const result = await api.load();
    if (!result.ok) {
      if (result.reason === 'unauthorized') {
        expired();
      } else {
        showGate(MESSAGES.loadFailed, { retry: load });
      }
      return;
    }
    const { state, section, answers } = result.data;
    if (state === 'submitted') {
      showGate(MESSAGES.submitted, { diary: true });
    } else if (state === 'ineligible') {
      showGate(MESSAGES.ineligible);
    } else {
      applyAnswers(form, answers ?? {});
      gate.panel.hidden = true;
      survey.hidden = false;
      nav.showSection(Math.max(0, Math.min(Number.isInteger(section) ? section : 0, lastSection)));
    }
  }

  await load();
  return { token, nav, load };
}
