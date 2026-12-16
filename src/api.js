// The questionnaire's three calls to the ELiDDI backend (ELiDDI_backend
// app/questionnaire.py). None throws; each returns
//   { ok: true, data }
//   { ok: false, reason: 'unauthorized' }  the login is missing, over or not for this study (401)
//   { ok: false, reason: 'conflict' }       already submitted, or not eligible (409)
//   { ok: false, reason: 'too-large' }      413
//   { ok: false, reason: 'network' }        the request could not be made
//   { ok: false, reason: 'server', status } anything else
export function createApi({ backendUrl, experimentID, getToken, fetchFn = (...a) => fetch(...a) }) {
  const base = `${backendUrl}/questionnaire/${encodeURIComponent(experimentID)}`;

  async function call(method, url, body) {
    const token = getToken();
    if (!token) {
      return { ok: false, reason: 'unauthorized' };
    }
    let response;
    try {
      response = await fetchFn(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
    } catch {
      return { ok: false, reason: 'network' };
    }
    if (response.status === 401) return { ok: false, reason: 'unauthorized' };
    if (response.status === 409) return { ok: false, reason: 'conflict' };
    if (response.status === 413) return { ok: false, reason: 'too-large' };
    if (!response.ok) return { ok: false, reason: 'server', status: response.status };
    try {
      return { ok: true, data: await response.json() };
    } catch {
      return { ok: false, reason: 'server', status: response.status };
    }
  }

  return {
    // -> data: { experimentID, state, section, answers }
    load: () => call('GET', base),
    // the section reached and every answer so far; state is 'in progress' or 'ineligible'
    saveDraft: ({ section, answers, state = 'in progress' }) =>
      call('PUT', base, { section, answers, state }),
    // the final answers go with it, so the last section is never lost
    submit: (answers) => call('POST', `${base}/submit`, { answers }),
  };
}
