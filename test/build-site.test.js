import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSite, deploySettings, SITE_FILES } from '../scripts/build-site.js';

const made = [];
const out = () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'site-')), '_site');
  made.push(dir);
  return dir;
};
afterEach(() =>
  made.splice(0).forEach((d) => rmSync(join(d, '..'), { recursive: true, force: true }))
);

describe('deploySettings', () => {
  it('keeps settings.js when nothing is overridden', async () => {
    const { default: current } = await import('../settings.js');
    expect(await deploySettings({})).toEqual(current);
  });

  it('applies each override', async () => {
    const settings = await deploySettings({
      BACKEND_URL: 'https://diary.example.org/',
      EXPERIMENT_ID: 'stratus-2',
      DIARY_URL: 'https://org.github.io/ELiDDI/',
    });
    expect(settings).toEqual({
      backendUrl: 'https://diary.example.org',
      experimentID: 'stratus-2',
      diaryUrl: 'https://org.github.io/ELiDDI/',
    });
  });

  it.each([
    ['BACKEND_URL', 'http://diary.example.org'],
    ['BACKEND_URL', 'not a url'],
    ['DIARY_URL', 'https://x.org/?a=1'],
    ['DIARY_URL', 'https://u:p@x.org/'],
    ['EXPERIMENT_ID', 'has space'],
    ['EXPERIMENT_ID', '../x'],
  ])('refuses %s = %s', async (name, value) => {
    await expect(deploySettings({ [name]: value })).rejects.toThrow();
  });

  it('allows http for localhost only', async () => {
    expect((await deploySettings({ BACKEND_URL: 'http://localhost:5000' })).backendUrl).toBe(
      'http://localhost:5000'
    );
  });
});

describe('buildSite', () => {
  it('copies only what the page needs', async () => {
    const dir = out();
    await buildSite(dir, {});
    for (const name of SITE_FILES) expect(existsSync(join(dir, name)), name).toBe(true);
    for (const name of ['test', 'node_modules', 'package.json', 'scripts', '.github']) {
      expect(existsSync(join(dir, name)), name).toBe(false);
    }
  });

  it('writes the overridden settings as the module the page imports', async () => {
    const dir = out();
    await buildSite(dir, { EXPERIMENT_ID: 'other' });
    const text = readFileSync(join(dir, 'settings.js'), 'utf8');
    expect(text).toContain('export default');
    expect(text).toContain('"experimentID": "other"');
    // the part after `export default` is plain JSON
    const built = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    expect(built.experimentID).toBe('other');
  });

  it('leaves settings.js in the repository alone', async () => {
    const before = readFileSync(join(import.meta.dirname, '..', 'settings.js'), 'utf8');
    await buildSite(out(), { EXPERIMENT_ID: 'other' });
    expect(readFileSync(join(import.meta.dirname, '..', 'settings.js'), 'utf8')).toBe(before);
  });
});
