// The questionnaire page: builds the generated scales, wires the conditional
// questions and the navigation. Saving and submitting are not connected yet
// (see the repository's issue on connecting to the backend): the submit button
// only shows the thank-you message.
import { renderScales } from './scales.js';
import { setupConditionals } from './conditional.js';
import { setupNavigation } from './navigation.js';

export function start(doc = document, hooks = {}) {
  renderScales(doc);
  const conditionals = setupConditionals(doc);
  return setupNavigation(doc, conditionals, {
    ...hooks,
    onSubmit(answers) {
      hooks.onSubmit?.(answers);
      const message = doc.getElementById('submitMessage');
      message.hidden = false;
      doc
        .getElementById('questionnaireForm')
        .querySelectorAll('input,select,button')
        .forEach((el) => (el.disabled = true));
      message.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    },
  });
}

if (typeof document !== 'undefined' && document.getElementById('questionnaireForm')) {
  start(document);
}
