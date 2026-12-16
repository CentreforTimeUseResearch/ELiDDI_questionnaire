// A fake ELiDDI backend for the questionnaire's three calls: it keeps one
// record, remembers every call, and can be told to fail the next call(s).
import { vi } from 'vitest';

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => {
    if (body === undefined) throw new SyntaxError('no body');
    return body;
  },
});

export function fakeBackend({ state = 'not started', section = 0, answers = {} } = {}) {
  const record = { state, section, answers };
  const calls = [];
  const failures = [];

  const fetchFn = vi.fn(async (url, options = {}) => {
    const method = options.method ?? 'GET';
    const body = options.body ? JSON.parse(options.body) : undefined;
    calls.push({ method, url, token: options.headers?.Authorization, body });
    const failure = failures.shift();
    if (failure === 'network') throw new TypeError('Failed to fetch');
    if (typeof failure === 'number') return reply(failure, { error: 'failed' });

    if (method === 'GET') return reply(200, { experimentID: 'mumtime', ...record });
    if (url.endsWith('/submit')) {
      if (record.state === 'ineligible') return reply(409, { error: 'not eligible' });
      record.state = 'submitted';
      record.answers = body.answers;
      return reply(200, { state: 'submitted' });
    }
    if (record.state === 'submitted') return reply(409, { error: 'submitted' });
    record.state = body.state;
    record.section = body.section;
    record.answers = body.answers;
    return reply(200, { state: record.state });
  });

  return {
    fetchFn,
    calls,
    record,
    // the next call fails: 'network', or an HTTP status
    failNext: (...specs) => failures.push(...specs),
    drafts: () => calls.filter((c) => c.method === 'PUT'),
  };
}
