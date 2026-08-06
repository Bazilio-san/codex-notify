import assert from 'node:assert/strict';
import test from 'node:test';

import { formatNotification, parseEvent } from '../src/notifier.js';
import { escapeHtml, truncateText } from '../src/telegram.js';

const config = {
  telegram: { includeLastMessage: true },
  debug: false,
};

test('formatNotification formats and escapes a Codex completion event', () => {
  const text = formatNotification(
    {
      type: 'agent-turn-complete',
      cwd: 'C:\\work\\demo',
      'input-messages': ['Fix <bug>'],
      'last-assistant-message': 'Done & tested',
    },
    config,
  );

  assert.match(text, /<code>demo<\/code>/);
  assert.match(text, /Fix &lt;bug&gt;/);
  assert.match(text, /Done &amp; tested/);
});

test('parseEvent rejects malformed JSON with a useful error', () => {
  assert.throws(() => parseEvent('{bad'), /некорректный JSON/);
});

test('Telegram helpers escape HTML and truncate long text', () => {
  assert.equal(escapeHtml('<a&b>'), '&lt;a&amp;b&gt;');
  assert.equal(truncateText('abcdef', 4), 'abc…');
});
