import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS, displaySettingsScript, parseSettings, settingsAttributes, STORAGE_KEY } from '../src/settings/displaySettings.ts';

/** Runs the head script against a stand-in document and storage, and returns the attributes it set. */
function runScript(stored: string | null, throwOnRead = false) {
  const script = displaySettingsScript(true);
  assert.ok(script);
  const attributes: Record<string, string> = {};
  const document = { documentElement: { setAttribute: (name: string, value: string) => { attributes[name] = value; } } };
  const localStorage = {
    getItem: (key: string) => {
      if (throwOnRead) throw new Error('blocked');
      return key === STORAGE_KEY ? stored : null;
    },
  };
  new Function('document', 'localStorage', script)(document, localStorage);
  return attributes;
}

test('with persistence off there is no head script', () => {
  assert.equal(displaySettingsScript(false), null);
});

test('the head script restores saved choices', () => {
  assert.deepEqual(runScript(JSON.stringify({ theme: 'dark', typeface: 'editorial' })), {
    'data-theme': 'dark', 'data-typeface': 'editorial',
  });
});

test('the head script ignores missing, default, unknown and unreadable values', () => {
  assert.deepEqual(runScript(null), {});
  assert.deepEqual(runScript(JSON.stringify({ theme: 'sepia', typeface: 'functional' })), {});
  assert.deepEqual(runScript('{not json'), {});
  assert.deepEqual(runScript('{}', true), {});
});

test('a saved page-wide pause from the retired third control stays retired', () => {
  assert.deepEqual(runScript(JSON.stringify({ theme: 'dark', motion: 'paused' })), { 'data-theme': 'dark' });
  assert.deepEqual(parseSettings({ theme: 'dark', motion: 'paused' }), { theme: 'dark', typeface: 'functional' });
});

test('defaults leave the root element without attributes', () => {
  assert.deepEqual(settingsAttributes(DEFAULT_SETTINGS), { 'data-theme': null, 'data-typeface': null });
  assert.deepEqual(parseSettings({ theme: 'nope', typeface: 'technical' }), { theme: null, typeface: 'technical' });
  assert.deepEqual(parseSettings(null), DEFAULT_SETTINGS);
});
