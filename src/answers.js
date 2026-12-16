// All the answers as one object, with the prototype's field names as keys.
//   - a radio group, select, text or number field: its value (a string)
//   - a group of checkboxes, or a name ending in [] (the children's ages):
//     a list of values, in page order
// Disabled controls (a follow-up that is not showing) and empty ones are left
// out, so an unanswered question has no key.
export function collectAnswers(form) {
  const answers = {};
  const add = (name, value, asList) => {
    if (asList) {
      (answers[name] ??= []).push(value);
    } else {
      answers[name] = value;
    }
  };
  for (const control of form.elements) {
    if (!control.name || control.disabled) continue;
    const { type, name } = control;
    if (type === 'checkbox') {
      if (control.checked) add(name, control.value, true);
    } else if (type === 'radio') {
      if (control.checked) add(name, control.value, false);
    } else if (type === 'button' || type === 'submit' || type === 'reset') {
      continue;
    } else if (control.value !== '') {
      add(name, control.value, name.endsWith('[]'));
    }
  }
  return answers;
}

// Puts saved answers back into the form, the way a person would: in page
// order, firing each control's own change or input event, so the follow-up
// questions an answer reveals appear (and are filled in) as they would have.
// The children's count comes first in page order, so its rows of ages exist
// before the ages are set.
export function applyAnswers(form, answers) {
  const fire = (control, type) => control.dispatchEvent(new Event(type, { bubbles: true }));
  const seen = {};
  // form.elements is live: the rows of ages made by the children's count are met as they appear
  for (let i = 0; i < form.elements.length; i++) {
    const control = form.elements[i];
    const { name, type } = control;
    if (!name || !(name in answers)) continue;
    const saved = answers[name];
    if (type === 'checkbox') {
      control.checked = Array.isArray(saved) && saved.includes(control.value);
      if (control.checked) fire(control, 'change');
    } else if (type === 'radio') {
      control.checked = saved === control.value;
      if (control.checked) fire(control, 'change');
    } else if (name.endsWith('[]')) {
      const index = (seen[name] = (seen[name] ?? -1) + 1);
      control.value = Array.isArray(saved) ? (saved[index] ?? '') : '';
    } else if (control.tagName === 'SELECT') {
      control.value = saved;
      fire(control, 'change');
    } else {
      control.value = saved;
      fire(control, 'input');
    }
  }
}
