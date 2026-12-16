import { describe, it, expect, vi } from 'vitest';
import { forgetToken, takeToken, TOKEN_KEY } from '../src/token.js';

function setup({ hash = '', stored = null } = {}) {
  const store = new Map(stored ? [[TOKEN_KEY, stored]] : []);
  return {
    location: { hash, pathname: '/ELiDDI_questionnaire/', search: '' },
    history: { state: null, replaceState: vi.fn() },
    storage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    },
    store,
  };
}

describe('takeToken', () => {
  it('reads the token from the fragment and removes the fragment from the address and history', () => {
    const env = setup({ hash: '#token=abc123' });
    expect(takeToken(env)).toBe('abc123');
    expect(env.history.replaceState).toHaveBeenCalledWith(null, '', '/ELiDDI_questionnaire/');
  });

  it('keeps the token for the tab, in session storage only', () => {
    const env = setup({ hash: '#token=abc123' });
    takeToken(env);
    expect(env.store.get(TOKEN_KEY)).toBe('abc123');
  });

  it('decodes a token the diary encoded', () => {
    expect(takeToken(setup({ hash: '#token=a%2Bb%2Fc%3D' }))).toBe('a+b/c=');
  });

  it('uses the stored token on a reload, when there is no fragment', () => {
    const env = setup({ stored: 'abc123' });
    expect(takeToken(env)).toBe('abc123');
    expect(env.history.replaceState).not.toHaveBeenCalled();
  });

  it('a new token replaces the stored one', () => {
    const env = setup({ hash: '#token=new', stored: 'old' });
    expect(takeToken(env)).toBe('new');
    expect(env.store.get(TOKEN_KEY)).toBe('new');
  });

  it('has no token without a fragment or a stored one', () => {
    expect(takeToken(setup())).toBeNull();
  });

  it('removes any other fragment too, and does not take it for a token', () => {
    const env = setup({ hash: '#section-3' });
    expect(takeToken(env)).toBeNull();
    expect(env.history.replaceState).toHaveBeenCalledWith(null, '', '/ELiDDI_questionnaire/');
  });

  it('keeps the query string of the address when it removes the fragment', () => {
    const env = setup({ hash: '#token=t' });
    env.location.search = '?lang=en';
    takeToken(env);
    expect(env.history.replaceState).toHaveBeenCalledWith(
      null,
      '',
      '/ELiDDI_questionnaire/?lang=en'
    );
  });

  it('still returns the token when storage refuses writes or reads', () => {
    const env = setup({ hash: '#token=t' });
    env.storage.setItem = () => {
      throw new Error('blocked');
    };
    expect(takeToken(env)).toBe('t');
    env.storage.getItem = () => {
      throw new Error('blocked');
    };
    expect(takeToken(setup())).toBeNull();
    expect(takeToken({ ...setup(), storage: env.storage })).toBeNull();
  });
});

describe('forgetToken', () => {
  it('removes the stored token', () => {
    const env = setup({ stored: 'abc' });
    forgetToken(env.storage);
    expect(env.store.has(TOKEN_KEY)).toBe(false);
  });
});
