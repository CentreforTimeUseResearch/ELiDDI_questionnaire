import { describe, it, expect, vi } from 'vitest';
import { createApi } from '../src/api.js';

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => {
    if (body === undefined) throw new SyntaxError('no body');
    return body;
  },
});
const api = (fetchFn, token = 'tok') =>
  createApi({
    backendUrl: 'https://diary.example.org',
    experimentID: 'mumtime',
    getToken: () => token,
    fetchFn,
  });

describe('the three calls', () => {
  it('load asks for the questionnaire of the study with the token', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { state: 'in progress' }));
    expect(await api(fetchFn).load()).toEqual({ ok: true, data: { state: 'in progress' } });
    const [url, options] = fetchFn.mock.calls[0];
    expect(url).toBe('https://diary.example.org/questionnaire/mumtime');
    expect(options.method).toBe('GET');
    expect(options.headers.Authorization).toBe('Bearer tok');
    expect(options.cache).toBe('no-store');
  });

  it('saveDraft puts the section, the answers and the state', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { state: 'in progress' }));
    await api(fetchFn).saveDraft({ section: 2, answers: { age: '34' } });
    const [url, options] = fetchFn.mock.calls[0];
    expect(url).toBe('https://diary.example.org/questionnaire/mumtime');
    expect(options.method).toBe('PUT');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual({
      section: 2,
      answers: { age: '34' },
      state: 'in progress',
    });
  });

  it('saveDraft can say ineligible', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { state: 'ineligible' }));
    await api(fetchFn).saveDraft({ section: 0, answers: {}, state: 'ineligible' });
    expect(JSON.parse(fetchFn.mock.calls[0][1].body).state).toBe('ineligible');
  });

  it('submit posts the final answers', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, { state: 'submitted' }));
    expect(await api(fetchFn).submit({ age: '34' })).toEqual({
      ok: true,
      data: { state: 'submitted' },
    });
    const [url, options] = fetchFn.mock.calls[0];
    expect(url).toBe('https://diary.example.org/questionnaire/mumtime/submit');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ answers: { age: '34' } });
  });

  it('puts the study in the address safely', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, {}));
    await createApi({
      backendUrl: 'https://x.org',
      experimentID: 'a b/c',
      getToken: () => 't',
      fetchFn,
    }).load();
    expect(fetchFn.mock.calls[0][0]).toBe('https://x.org/questionnaire/a%20b%2Fc');
  });
});

describe('failures', () => {
  it.each([
    [401, { ok: false, reason: 'unauthorized' }],
    [409, { ok: false, reason: 'conflict' }],
    [413, { ok: false, reason: 'too-large' }],
    [500, { ok: false, reason: 'server', status: 500 }],
    [422, { ok: false, reason: 'server', status: 422 }],
  ])('an HTTP %s', async (status, expected) => {
    const fetchFn = vi.fn().mockResolvedValue(reply(status, {}));
    expect(await api(fetchFn).load()).toEqual(expected);
  });

  it('a network error', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await api(fetchFn).submit({})).toEqual({ ok: false, reason: 'network' });
  });

  it('an answer that is not JSON', async () => {
    const fetchFn = vi.fn().mockResolvedValue(reply(200, undefined));
    expect(await api(fetchFn).load()).toEqual({ ok: false, reason: 'server', status: 200 });
  });

  it('no token means unauthorized, without calling the server', async () => {
    const fetchFn = vi.fn();
    expect(await api(fetchFn, null).load()).toEqual({ ok: false, reason: 'unauthorized' });
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
