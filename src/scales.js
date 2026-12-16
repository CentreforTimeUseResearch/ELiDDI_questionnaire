// The two rating scales and the life-satisfaction row are generated, as in the
// prototype: compact, mobile-friendly response rows.

export const TIME_ITEMS = [
  'I often feel that I do not have enough time to do everything I need to do.',
  'I feel rushed in my everyday life.',
  'I often have to give up activities that are important to me because I do not have enough time.',
  'I have enough time for myself.',
  'I have enough time to spend with my children in the way I would like.',
  'I feel in control of how I spend my time.',
];
export const AGREEMENT = [
  'Strongly disagree',
  'Disagree',
  'Neither agree nor disagree',
  'Agree',
  'Strongly agree',
];

export const MENTAL_ITEMS = [
  'Remembering and keeping track of tasks that need to be done for my child(ren) or family.',
  'Anticipating future needs, such as childcare arrangements, appointments or household supplies.',
  'Planning and organising family activities, appointments and daily routines.',
  "Making decisions about my child(ren)'s care and everyday needs.",
  'Keeping track of what other family members need to do to ensure household and care responsibilities are completed.',
  'Thinking about family or household tasks even when I am doing something else, such as paid work or leisure.',
];
export const FREQUENCY = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'];

function scaleRows(items, labels, firstNumber, namePrefix) {
  return items
    .map(
      (item, i) => `
    <fieldset class="matrix-row"><legend class="fw-semibold fs-6">${i + firstNumber}. ${item} <span class="text-danger">*</span></legend>
      <div class="matrix-options">${labels
        .map(
          (label, j) =>
            `<label class="form-check"><input class="form-check-input" type="radio" name="${namePrefix}_${i + 1}" value="${label}" ${j === 0 ? 'required' : ''}> <span class="form-check-label">${label}</span></label>`
        )
        .join('')}</div>
    </fieldset>`
    )
    .join('');
}

export function renderScales(doc = document) {
  doc.getElementById('timeScale').innerHTML = scaleRows(
    TIME_ITEMS,
    AGREEMENT,
    17,
    'time_experience'
  );
  doc.getElementById('mentalLoadScale').innerHTML = scaleRows(
    MENTAL_ITEMS,
    FREQUENCY,
    26,
    'mental_load'
  );

  const satisfaction = doc.getElementById('lifeSatisfaction');
  satisfaction.innerHTML = Array.from(
    { length: 11 },
    (_, i) =>
      `<label class="btn btn-outline-mumtime life-satisfaction-option px-3"><input class="visually-hidden" type="radio" name="life_satisfaction" value="${i}" ${i === 0 ? 'required' : ''}>${i}</label>`
  ).join('');
  const updateSelection = () => {
    satisfaction.querySelectorAll('.life-satisfaction-option').forEach((label) => {
      label.classList.toggle('selected', label.querySelector('input').checked);
    });
  };
  satisfaction
    .querySelectorAll('input[name="life_satisfaction"]')
    .forEach((input) => input.addEventListener('change', updateSelection));
}
