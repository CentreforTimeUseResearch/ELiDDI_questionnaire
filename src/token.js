// The login token comes from the diary in the address, after the #:
//   <questionnaire url>#token=<login token>
// It is taken out at once and removed from the address bar and the history
// entry (history.replaceState), then kept in this tab's session storage so a
// reload works. It never goes in a query string, a cookie or local storage.
// ELiDDI ADR 0012, Decision 3.
export const TOKEN_KEY = 'eliddi.questionnaire.token';

export function takeToken({ location, history, storage }) {
  const fromAddress = new URLSearchParams(location.hash.replace(/^#/, '')).get('token');
  if (location.hash !== '') {
    // remove the whole fragment, token or not, so nothing lingers
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  if (fromAddress) {
    try {
      storage.setItem(TOKEN_KEY, fromAddress);
    } catch {
      // storage that refuses writes: the token then lasts only until a reload
    }
    return fromAddress;
  }
  try {
    return storage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function forgetToken(storage) {
  try {
    storage.removeItem(TOKEN_KEY);
  } catch {
    // nothing to forget
  }
}
