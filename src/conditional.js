// What shows, hides, enables, clears and excludes what, ported from the
// prototype's script with its behaviour unchanged. Everything is attached to
// the elements of `doc`, so tests can run it on a copy of the page.

export function setupConditionals(doc = document) {
  const $ = (id) => doc.getElementById(id);
  const all = (selector) => [...doc.querySelectorAll(selector)];
  const checkedValue = (name) => doc.querySelector(`input[name="${name}"]:checked`)?.value;
  const isChoice = (field) => field.type === 'radio' || field.type === 'checkbox';
  const clear = (field) => {
    if (isChoice(field)) field.checked = false;
    else field.value = '';
  };

  // Show a compact Yes/No follow-up directly beneath each selected care option.
  function setupCareOptionGroup(groupName, containerId) {
    const container = $(containerId);
    const update = () => {
      container.querySelectorAll('input[type="checkbox"][data-care-option]').forEach((checkbox) => {
        const option = checkbox.closest('.care-option');
        const followup = option.querySelector('.care-followup');
        if (!followup) return;
        followup.hidden = !checkbox.checked;
        followup.querySelectorAll('input').forEach((field) => {
          field.disabled = !checkbox.checked;
          if (!checkbox.checked) clear(field);
          if (field.classList.contains('care-other-text')) field.required = checkbox.checked;
        });
      });
    };
    container
      .querySelectorAll(`input[name="${groupName}"]`)
      .forEach((input) => input.addEventListener('change', update));
    update();
  }
  setupCareOptionGroup('childcare_provider', 'childcareProviders');
  const childcareNoOtherProvider = $('childcareNoOtherProvider');
  all('input[name="childcare_provider"]').forEach((input) =>
    input.addEventListener('change', () => {
      if (input === childcareNoOtherProvider && childcareNoOtherProvider.checked) {
        all('input[name="childcare_provider"]').forEach((other) => {
          if (other !== childcareNoOtherProvider) other.checked = false;
        });
      } else if (input !== childcareNoOtherProvider && input.checked) {
        childcareNoOtherProvider.checked = false;
      }
    })
  );
  setupCareOptionGroup('adultcare_recipient', 'adultCareRecipients');
  setupCareOptionGroup('adultcare_provider', 'adultCareProviders');

  const adultCareFollowUps = $('adultCareFollowUps');
  function updateAdultCareVisibility() {
    const active = checkedValue('adultcare_involved') === 'Yes';
    adultCareFollowUps.hidden = !active;
    adultCareFollowUps.querySelectorAll('.care-option').forEach((option) => {
      const checkbox = option.querySelector('input[type="checkbox"][data-care-option]');
      const followup = option.querySelector('.care-followup');
      checkbox.disabled = !active;
      if (!followup) return;
      followup.hidden = !active || !checkbox.checked;
      followup.querySelectorAll('input').forEach((field) => {
        field.disabled = !active || !checkbox.checked;
        if (!active) clear(field);
      });
      if (!active) checkbox.checked = false;
    });
  }
  all('input[name="adultcare_involved"]').forEach((el) =>
    el.addEventListener('change', updateAdultCareVisibility)
  );
  updateAdultCareVisibility();

  // Conditional open-text and numeric fields.
  // Deviation from the prototype, which compared with "Self-describe" (no such
  // option: the value is "Other"), so the text box was disabled whatever was
  // chosen once any gender was picked. It also started enabled, so it could
  // hold an answer for a gender that was not self-described; it now
  // starts disabled like the other follow-up texts.
  const genderSelf = $('genderSelf');
  const updateGender = () => {
    const active = checkedValue('gender') === 'Other';
    genderSelf.disabled = !active;
    if (!active) genderSelf.value = '';
  };
  all('input[name="gender"]').forEach((el) => el.addEventListener('change', updateGender));
  updateGender();
  $('nationality').addEventListener('change', (e) => {
    const field = $('nationalityOther');
    const active = e.target.value === 'Other';
    field.hidden = !active;
    field.disabled = !active;
    field.required = active;
    if (!active) field.value = '';
  });
  $('education').addEventListener('change', (e) => {
    const el = $('educationOther');
    el.hidden = e.target.value !== 'Other';
    el.disabled = el.hidden;
    if (el.hidden) el.value = '';
  });

  const employmentBoxes = [...doc.querySelectorAll('input[name="employment_status"]')];
  const employmentSelected = (value) =>
    employmentBoxes.some((box) => box.checked && box.value === value);

  function updateEmploymentDetails() {
    const hasPaidWork =
      employmentSelected('Employed full-time') ||
      employmentSelected('Employed part-time') ||
      employmentSelected('Self-employed') ||
      employmentSelected('Parental / maternity leave');
    const isEmployee =
      employmentSelected('Employed full-time') ||
      employmentSelected('Employed part-time') ||
      employmentSelected('Parental / maternity leave');
    const isSelfEmployed = employmentSelected('Self-employed');
    const isUnemployed = employmentSelected('Not currently in paid employment');
    const isOther = employmentSelected('Other');

    $('unemployedDetails').hidden = !isUnemployed;
    $('unemployedDetails')
      .querySelectorAll('input, select')
      .forEach((field) => {
        const isNestedBarrierField = field.id === 'jobBarrier' || field.id === 'jobBarrierOther';
        if (!isNestedBarrierField) field.disabled = !isUnemployed;
        field.required =
          isUnemployed &&
          (field.id === 'unemployedDuration' ||
            field.name === 'ever_worked' ||
            field.name === 'wants_job');
        if (!isUnemployed) clear(field);
      });

    const selfDetails = $('selfEmploymentDetails');
    selfDetails.hidden = !isSelfEmployed;
    selfDetails.querySelectorAll('input').forEach((field) => {
      field.disabled = !isSelfEmployed;
      if (!isSelfEmployed) field.checked = false;
    });
    const selfOtherActive =
      isSelfEmployed &&
      doc.querySelector('input[name="self_employment_type"][value="Other"]:checked');
    const selfOther = $('selfEmploymentOther');
    selfOther.hidden = !selfOtherActive;
    selfOther.disabled = !selfOtherActive;
    selfOther.required = !!selfOtherActive;
    if (!selfOtherActive) selfOther.value = '';

    const otherField = $('employmentOther');
    otherField.hidden = !isOther;
    otherField.disabled = !isOther;
    otherField.required = isOther;
    if (!isOther) otherField.value = '';

    $('q6WorkDetails').hidden = !hasPaidWork;
    $('q7WorkArrangements').hidden = !hasPaidWork;

    const hours = $('workHours');
    hours.disabled = !hasPaidWork;
    hours.required = hasPaidWork;
    if (!hasPaidWork) hours.value = '';

    const sectorWrap = $('employmentSectorWrap');
    sectorWrap.hidden = !isEmployee;
    sectorWrap.querySelectorAll('input').forEach((field) => {
      field.disabled = !isEmployee;
      field.required = isEmployee;
      if (!isEmployee) field.checked = false;
    });

    ['workFlexibilityWrap', 'workInterruptionsWrap', 'workFromHomeWrap'].forEach((id) => {
      $(id)
        .querySelectorAll('input')
        .forEach((field) => {
          field.disabled = !hasPaidWork;
          field.required = hasPaidWork && field.name === 'work_flexibility';
          if (!hasPaidWork) field.checked = false;
        });
    });

    $('employmentIneligible').hidden = true;
    $('jobBarrierWrap').hidden = true;
    $('jobBarrier').disabled = true;
    $('jobBarrier').required = false;
    $('jobBarrier').value = '';
    $('jobBarrierOther').hidden = true;
    $('jobBarrierOther').disabled = true;
    $('jobBarrierOther').value = '';
  }

  // "Not currently in paid employment" and "Prefer not to say" stand alone.
  employmentBoxes.forEach((box) =>
    box.addEventListener('change', () => {
      const exclusiveValues = ['Not currently in paid employment', 'Prefer not to say'];
      if (box.checked && exclusiveValues.includes(box.value)) {
        employmentBoxes.forEach((other) => {
          if (other !== box) other.checked = false;
        });
      } else if (box.checked) {
        employmentBoxes.forEach((other) => {
          if (exclusiveValues.includes(other.value)) other.checked = false;
        });
      }
      employmentBoxes[0].setCustomValidity(
        employmentBoxes.some((item) => item.checked) ? '' : 'Please select at least one answer.'
      );
      updateEmploymentDetails();
    })
  );

  all('input[name="self_employment_type"]').forEach((el) =>
    el.addEventListener('change', () => {
      const active =
        doc.querySelector('input[name="self_employment_type"][value="Other"]:checked') !== null;
      const field = $('selfEmploymentOther');
      field.hidden = !active;
      field.disabled = !active;
      field.required = active;
      if (!active) field.value = '';
    })
  );

  all('input[name="ever_worked"]').forEach((el) =>
    el.addEventListener('change', () => {
      const neverWorked = checkedValue('ever_worked') === 'No';
      $('employmentIneligible').hidden = !neverWorked;
      all('input[name="wants_job"]').forEach((field) => {
        field.disabled = neverWorked;
        field.required = !neverWorked;
        if (neverWorked) field.checked = false;
      });
      const barrier = $('jobBarrier');
      barrier.disabled = true;
      barrier.required = false;
      barrier.value = '';
      $('jobBarrierWrap').hidden = true;
    })
  );

  all('input[name="wants_job"]').forEach((el) =>
    el.addEventListener('change', () => {
      const wants = checkedValue('wants_job') === 'Yes';
      const wrap = $('jobBarrierWrap');
      const select = $('jobBarrier');
      wrap.hidden = !wants;
      select.disabled = !wants;
      select.required = wants;
      if (!wants) {
        select.value = '';
        $('jobBarrierOther').value = '';
        $('jobBarrierOther').hidden = true;
        $('jobBarrierOther').disabled = true;
      }
    })
  );

  $('jobBarrier').addEventListener('change', (e) => {
    const field = $('jobBarrierOther');
    const active = e.target.value === 'Other reason';
    field.hidden = !active;
    field.disabled = !active;
    field.required = active;
    if (!active) field.value = '';
  });
  updateEmploymentDetails();

  all('input[name="social_class"]').forEach((el) =>
    el.addEventListener('change', () => {
      const active = checkedValue('social_class') === 'Other / self-describe';
      const field = $('socialClassOther');
      field.disabled = !active;
      if (!active) field.value = '';
    })
  );

  // Deviation from the prototype: the mortgage question (for owners) and the
  // "Other" housing text are hidden by CSS only, so a changed answer left an
  // answer behind that nobody could see. They are now disabled and cleared
  // like every other follow-up.
  function updateHousing() {
    const status = checkedValue('housing_status');
    const owns = status === 'Own';
    all('input[name="mortgage"]').forEach((field) => {
      field.disabled = !owns;
      if (!owns) field.checked = false;
    });
    const other = $('housingOther');
    other.disabled = status !== 'Other';
    if (other.disabled) other.value = '';
  }
  all('input[name="housing_status"]').forEach((el) => el.addEventListener('change', updateHousing));
  updateHousing();

  // One row of Years and Months per child, keeping what was already typed.
  $('childrenCount').addEventListener('input', (e) => {
    const count = Math.max(0, Math.min(30, Number(e.target.value) || 0));
    const wrap = $('childrenAgesWrap');
    const container = $('childrenAgeInputs');
    wrap.hidden = count === 0;

    const previousYears = [
      ...container.querySelectorAll('input[name="children_ages_years[]"]'),
    ].map((input) => input.value);
    const previousMonths = [
      ...container.querySelectorAll('input[name="children_ages_months[]"]'),
    ].map((input) => input.value);

    container.innerHTML = Array.from(
      { length: count },
      (_, i) => `
      <div class="col-12 col-md-6">
        <fieldset class="border rounded-3 p-3 h-100">
          <legend class="float-none w-auto px-1 fs-6 fw-semibold mb-2">Child ${i + 1}</legend>
          <div class="row g-2">
            <div class="col-6">
              <label class="form-label" for="childAgeYears${i + 1}">Years</label>
              <input type="number" min="0" max="110" step="1" id="childAgeYears${i + 1}" name="children_ages_years[]" class="form-control" placeholder="0" required>
            </div>
            <div class="col-6">
              <label class="form-label" for="childAgeMonths${i + 1}">Months</label>
              <input type="number" min="0" max="11" step="1" id="childAgeMonths${i + 1}" name="children_ages_months[]" class="form-control" placeholder="0" required>
            </div>
          </div>
        </fieldset>
      </div>`
    ).join('');

    container.querySelectorAll('input[name="children_ages_years[]"]').forEach((input, i) => {
      input.value = previousYears[i] || '';
    });
    container.querySelectorAll('input[name="children_ages_months[]"]').forEach((input, i) => {
      input.value = previousMonths[i] || '';
    });
  });

  all('input[name="chronic_conditions"]').forEach((el) =>
    el.addEventListener('change', () => {
      const show = (checkedValue('chronic_conditions') || '').startsWith('Yes');
      const wrap = $('chronicDetailsWrap');
      const field = $('chronicDetails');
      wrap.hidden = !show;
      field.disabled = !show;
      if (!show) field.value = '';
    })
  );
  all('input[name="family_structure"]').forEach((el) =>
    el.addEventListener('change', () => {
      const active = checkedValue('family_structure') === 'Other';
      const field = $('familyStructureOther');
      field.disabled = !active;
      if (!active) field.value = '';
    })
  );
  all('input[name="mental_responsibility"]').forEach((el) =>
    el.addEventListener('change', () => {
      const active = checkedValue('mental_responsibility') === 'Other';
      const field = $('mentalResponsibilityOther');
      field.disabled = !active;
      if (!active) field.value = '';
    })
  );

  function bindOtherCheckbox(groupName, value, fieldId) {
    const field = $(fieldId);
    all(`input[name="${groupName}"]`).forEach((el) =>
      el.addEventListener('change', () => {
        const active = all(`input[name="${groupName}"]:checked`).some((x) => x.value === value);
        field.disabled = !active;
        if (!active) field.value = '';
      })
    );
  }
  bindOtherCheckbox('help_who', 'Other', 'helpWhoOther');
  bindOtherCheckbox('help_type', 'Other', 'helpTypeOther');

  // Exclusive options for "live alone" and "no help" responses.
  function makeExclusive(groupName, exclusiveValue) {
    const boxes = all(`input[name="${groupName}"]`);
    boxes.forEach((box) =>
      box.addEventListener('change', () => {
        if (box.checked && box.value === exclusiveValue) {
          boxes.forEach((other) => {
            if (other !== box) other.checked = false;
          });
        } else if (box.checked) {
          boxes.forEach((other) => {
            if (other.value === exclusiveValue) other.checked = false;
          });
        }
      })
    );
  }
  makeExclusive('household', 'Live alone');
  makeExclusive('help_who', 'No help received');
  makeExclusive('help_type', 'No help received');

  return { employmentBoxes, employmentSelected };
}
