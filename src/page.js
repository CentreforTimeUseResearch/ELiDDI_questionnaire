// The questionnaire form: builds the generated scales and wires the
// conditional questions and the navigation. What happens with the answers
// (saving, submitting) is passed in as hooks: see app.js.
import { renderScales } from './scales.js';
import { setupConditionals } from './conditional.js';
import { setupNavigation } from './navigation.js';

export function start(doc = document, hooks = {}) {
  renderScales(doc);
  const conditionals = setupConditionals(doc);
  return setupNavigation(doc, conditionals, hooks);
}
