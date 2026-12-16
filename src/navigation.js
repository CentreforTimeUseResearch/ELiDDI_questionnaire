// Moving between the seven sections, with validation only for the section
// being left, and the final submit. Ported from the prototype with its
// behaviour unchanged. What happens with the answers (saving, submitting) is
// passed in as hooks, so this file does not know about the network.
import { collectAnswers } from './answers.js';

export function setupNavigation(doc, { employmentBoxes, employmentSelected }, hooks = {}) {
  const $ = (id) => doc.getElementById(id);
  const survey = $('survey');
  const form = $('questionnaireForm');
  const panels = [...doc.querySelectorAll('.section-panel')];
  const backBtn = $('backBtn');
  const nextBtn = $('nextBtn');
  const submitBtn = $('submitBtn');
  const formError = $('formError');
  const progressBar = $('progressBar');
  const stepText = $('stepText');
  let current = 0;

  function showSection(index) {
    current = index;
    panels.forEach((panel, i) => panel.classList.toggle('active', i === index));
    backBtn.disabled = index === 0;
    nextBtn.hidden = index === panels.length - 1;
    submitBtn.hidden = index !== panels.length - 1;
    progressBar.style.width = `${((index + 1) / panels.length) * 100}%`;
    progressBar.parentElement.setAttribute(
      'aria-valuenow',
      Math.round(((index + 1) / panels.length) * 100)
    );
    stepText.textContent = `Section ${index + 1} of ${panels.length}`;
    formError.hidden = true;
    survey.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function validateCurrent() {
    const panel = panels[current];
    if (panel.querySelector('#childcareProviders')) {
      const checkGroup = (name, message) => {
        const options = [...panel.querySelectorAll(`input[name="${name}"]`)];
        if (!options.length) return true;
        const selected = options.some((option) => option.checked);
        options[0].setCustomValidity(selected ? '' : message);
        if (!selected) {
          options[0].reportValidity();
          options[0].setCustomValidity('');
          return false;
        }
        options[0].setCustomValidity('');
        return true;
      };
      if (!checkGroup('childcare_provider', 'Please select at least one childcare provider.')) {
        return false;
      }
      const adultInvolved =
        panel.querySelector('input[name="adultcare_involved"]:checked')?.value === 'Yes';
      if (adultInvolved) {
        if (
          !checkGroup(
            'adultcare_recipient',
            'Please select at least one adult who needed care or assistance.'
          )
        ) {
          return false;
        }
        if (
          !checkGroup(
            'adultcare_provider',
            'Please select at least one person or service that provided care.'
          )
        ) {
          return false;
        }
      }
    }
    if (panel.querySelector('#employmentOptions')) {
      const firstEmploymentOption = employmentBoxes[0];
      const hasEmploymentSelection = employmentBoxes.some((option) => option.checked);
      firstEmploymentOption.setCustomValidity(
        hasEmploymentSelection ? '' : 'Please select at least one answer.'
      );
      if (!hasEmploymentSelection) {
        firstEmploymentOption.reportValidity();
        return false;
      }
      const selfTypeOptions = [...doc.querySelectorAll('input[name="self_employment_type"]')];
      if (!$('selfEmploymentDetails').hidden) {
        const hasSelfType = selfTypeOptions.some((option) => option.checked);
        selfTypeOptions[0].setCustomValidity(
          hasSelfType ? '' : 'Please select at least one answer.'
        );
        if (!hasSelfType) {
          selfTypeOptions[0].reportValidity();
          return false;
        }
      } else {
        selfTypeOptions[0].setCustomValidity('');
      }
    }
    // Temporarily disable controls in hidden sections so browser validation only checks this section.
    const allControls = [...form.querySelectorAll('input, select, textarea')];
    allControls.forEach((control) => {
      control.dataset.wasDisabled = control.disabled ? '1' : '0';
      if (!panel.contains(control)) control.disabled = true;
    });
    const valid = form.reportValidity();
    allControls.forEach((control) => {
      if (control.dataset.wasDisabled !== '1') control.disabled = false;
      delete control.dataset.wasDisabled;
    });
    if (!valid) formError.hidden = true;
    return valid;
  }

  // Someone with no paid job now and never one before is screened out: the
  // study is for mothers who have had paid employment.
  function isScreenedOut() {
    return (
      employmentSelected('Not currently in paid employment') &&
      doc.querySelector('input[name="ever_worked"]:checked')?.value === 'No'
    );
  }

  nextBtn.addEventListener('click', () => {
    if (!validateCurrent()) return;
    if (isScreenedOut()) {
      $('employmentIneligible').hidden = false;
      $('employmentIneligible').scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      hooks.onScreenOut?.(collectAnswers(form), current);
      return;
    }
    const answers = collectAnswers(form);
    showSection(Math.min(current + 1, panels.length - 1));
    hooks.onContinue?.(answers, current);
  });
  backBtn.addEventListener('click', () => showSection(Math.max(current - 1, 0)));

  // Checkbox groups that are required as a whole.
  function validateCheckboxGroups() {
    const requiredGroups = ['household'];
    for (const group of requiredGroups) {
      if (doc.querySelectorAll(`input[name="${group}"]:checked`).length === 0) {
        const first = doc.querySelector(`input[name="${group}"]`);
        first.focus();
        first.setCustomValidity('Please select at least one answer.');
        first.reportValidity();
        first.setCustomValidity('');
        return false;
      }
    }
    return true;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateCurrent()) return;
    if (!validateCheckboxGroups()) return;
    hooks.onSubmit?.(collectAnswers(form));
  });

  return { showSection, validateCurrent, current: () => current, panels };
}
