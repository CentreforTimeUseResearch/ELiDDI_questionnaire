// Builds the folder that is deployed: only what the page needs (not the tests
// or the tooling), with the settings optionally overridden for another study.
//   node scripts/build-site.js [outputDir]
// Overrides come from the environment, and a missing one keeps what
// settings.js says: BACKEND_URL, EXPERIMENT_ID, DIARY_URL.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '..', '..');
export const SITE_FILES = ['index.html', 'settings.js', 'src', 'css', 'img', 'vendor'];

const EXPERIMENT_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

function addressOf(name, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} is not a web address: ${value}`);
  }
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
    throw new Error(`${name} must be https (http only for localhost): ${value}`);
  }
  if (url.search || url.hash || url.username) {
    throw new Error(`${name} must be an address with no query, fragment or login: ${value}`);
  }
  return url.href;
}

// -> the settings to deploy: the repository's, with any override applied
export async function deploySettings(env = process.env) {
  const { default: current } = await import(pathToFileURL(join(root, 'settings.js')).href);
  const settings = { ...current };
  if (env.BACKEND_URL)
    settings.backendUrl = addressOf('BACKEND_URL', env.BACKEND_URL).replace(/\/$/, '');
  if (env.DIARY_URL) settings.diaryUrl = addressOf('DIARY_URL', env.DIARY_URL);
  if (env.EXPERIMENT_ID) {
    if (!EXPERIMENT_ID.test(env.EXPERIMENT_ID)) {
      throw new Error(`EXPERIMENT_ID may use letters, digits, - and _ only: ${env.EXPERIMENT_ID}`);
    }
    settings.experimentID = env.EXPERIMENT_ID;
  }
  return settings;
}

export async function buildSite(outputDir, env = process.env) {
  const settings = await deploySettings(env);
  rmSync(outputDir, { recursive: true, force: true });
  mkdirSync(outputDir, { recursive: true });
  for (const name of SITE_FILES) {
    cpSync(join(root, name), join(outputDir, name), { recursive: true });
  }
  const original = readFileSync(join(root, 'settings.js'), 'utf8');
  const header = original.slice(0, original.indexOf('export default'));
  writeFileSync(
    join(outputDir, 'settings.js'),
    `${header}export default ${JSON.stringify(settings, null, 2)};\n`
  );
  return settings;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const settings = await buildSite(resolve(process.argv[2] ?? join(root, '_site')));
  console.log('Built the site with', settings);
}
