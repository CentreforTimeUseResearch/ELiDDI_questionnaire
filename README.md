# ELiDDI questionnaire

The questionnaire of the **MUMTIME** study: a static, hand-written page (HTML, CSS and JavaScript, no
framework and no runtime dependencies) that shares the ELiDDI backend and the login with the diary.
The design and the reasons are in
[ELiDDI ADR 0012](https://github.com/CentreforTimeUseResearch/ELiDDI/blob/main/docs/adr/0012-questionnaire-is-a-separate-app-sharing-the-backend.md).

The diary is the only entry point: it checks how far a Respondent has got and, when the questionnaire
is not finished, sends them here with their login token in the address. The page is in English only
for now.

## State of the work

- Done: the page itself, ported from the working prototype (7 sections, about 100 fields): every
  question, option, follow-up and required rule, with the prototype's wording and order.
- Not yet: reading the login token, saving drafts and submitting to the backend, and resuming
  (issue #2). Until then **Submit questionnaire** only shows the thank-you message, and the
  **Continue to Time Diary** link goes nowhere.

## Files

| Path                 | What                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`         | The page: all seven sections in one form, shown one at a time.                                                                                                          |
| `src/main.js`        | Starts the page: scales, conditional questions, navigation.                                                                                                             |
| `src/scales.js`      | The two rating scales and the 0 to 10 life-satisfaction row, which are generated.                                                                                       |
| `src/conditional.js` | What shows, hides, clears or excludes what (employment, care providers, children's ages, chronic conditions, other-text fields, exclusive options).                     |
| `src/navigation.js`  | Section by section navigation, validation of the section being left, the screen-out, submit. Saving and submitting are hooks (`onContinue`, `onScreenOut`, `onSubmit`). |
| `src/answers.js`     | All the answers as one object, keyed by the prototype's field names.                                                                                                    |
| `css/`, `img/`       | The prototype's stylesheets and logos. `vendor/bootstrap/` is Bootstrap 5.3.3 (see its README).                                                                         |
| `test/`              | Tests (Vitest and jsdom) that run against the real `index.html`.                                                                                                        |

## Answers

`collectAnswers(form)` gives one object. A radio group, a select or a text or number field is its
value (a string). A group of checkboxes, and the children's ages (`children_ages_years[]`,
`children_ages_months[]`), are lists in page order. A follow-up that is not showing, and an empty
field, leave nothing behind, so an unanswered question has no key.

## Where this differs from the prototype

The wording, order and rules are the prototype's. These changes are deliberate and small:

- The participant-ID gate and the eligibility reminder above it are gone: the diary is the entry
  point and the login replaces the ID.
- The "Questionnaire completed" message no longer says it is a prototype that saves nothing, and the
  link reads "Continue to Time Diary".
- The gender "Other (describe)" text box could never be used: the prototype compared the choice with
  "Self-describe", which is not an option, so any choice disabled it. It now enables for "Other".
- The children's and household responsibilities (questions 33 and 34) sat outside the seventh
  section's markup, so they showed under every section and made the page wider than a phone. They
  are now inside the seventh section.
- Three follow-ups were only hidden by CSS and kept a stale answer after the question above them
  changed: the "Other" gender text, the housing "Other" text and the mortgage question. They are now
  disabled and cleared like every other follow-up.

## Working on it

```bash
npm install
npm test           # watch mode; npm test -- --run to run once
npm run lint
npm run format
```

Serve the folder with any static server (for example `python -m http.server 8080`) and open
`http://localhost:8080/`. Husky runs lint-staged and the tests before each commit.

## Licence

MIT, see [LICENSE](LICENSE). The project and institution logos in `img/` belong to their owners.
