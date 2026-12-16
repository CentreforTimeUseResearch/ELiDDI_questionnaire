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
