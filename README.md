# ELiDDI questionnaire

The questionnaire of the **MUMTIME** study: a static, hand-written page (HTML, CSS and JavaScript, no
framework and no runtime dependencies) that shares the ELiDDI backend and the login with the diary.
The design and the reasons are in
[ELiDDI ADR 0012](https://github.com/CentreforTimeUseResearch/ELiDDI/blob/main/docs/adr/0012-questionnaire-is-a-separate-app-sharing-the-backend.md).

The diary is the only entry point: it checks how far a Respondent has got and, when the questionnaire
is not finished, sends them here with their login token in the address. The page is in English only
for now.

## How it works

1. The diary sends the Respondent here with the login token in the address, after the `#`:
   `<questionnaire url>#token=<login token>`. The page takes the token out at once, removes the whole
   fragment from the address bar and history (`history.replaceState`) and keeps the token in this tab's
   session storage so a reload works. With no token it asks the Respondent to open the questionnaire
   from the diary.
2. It asks the backend where they are (`GET /questionnaire/<experimentID>`): not started, in progress
   (it resumes at the saved section with the answers filled in), submitted (a thank-you and the way
   back to the diary) or ineligible (a thank-you, nothing more).
3. At each **Continue** it saves a draft (`PUT`, the section reached and every answer so far). The
   "never had a paid job" screen-out saves what was answered with the state `ineligible`.
4. **Submit questionnaire** sends the final answers (`POST .../submit`), then shows
   **Continue to Time Diary**, which goes to the diary in the same tab.

Failures never lose answers. A save or submit that cannot reach the backend shows a message above the
form with **Try again**, and the answers stay on the page. Loading that cannot reach the backend keeps
the form closed, with **Try again**. A login that has ended (`401`) asks the Respondent to log in again
from the diary. A questionnaire that was submitted elsewhere (`409`) shows the finished page.

## Settings

`settings.js` is the one file to change for a deployment:

| Setting        | Meaning                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------ |
| `backendUrl`   | The ELiDDI backend, no trailing slash. It must list this page's origin in `ELIDDI_CORS_ORIGINS`. |
| `experimentID` | The study. Must match the diary's `general.experimentID` and the Respondents' registered study.  |
| `diaryUrl`     | The diary, where **Continue to Time Diary** goes.                                                |

The diary's `general.questionnaire.url` must be this page's address.

## Files

| Path                 | What                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`         | The page: all seven sections in one form, shown one at a time.                                                                                                          |
| `src/main.js`        | Starts the app with the settings.                                                                                                                                       |
| `src/app.js`         | Takes the token, loads, resumes, saves drafts, submits and shows the failures.                                                                                          |
| `src/api.js`         | The three backend calls. None throws.                                                                                                                                   |
| `src/token.js`       | Takes the token from the address and keeps it for the tab.                                                                                                              |
| `src/page.js`        | Builds the form: scales, conditional questions, navigation.                                                                                                             |
| `settings.js`        | The backend, study and diary addresses.                                                                                                                                 |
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
