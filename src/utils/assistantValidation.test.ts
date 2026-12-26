import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConversationInput,
  validateAssistantPayload,
} from './assistantValidation';

test('validateAssistantPayload rejects empty, non-object, and oversized messages', () => {
  assert.equal(validateAssistantPayload(null).ok, false);
  assert.equal(validateAssistantPayload({ message: '   ' }).ok, false);
  assert.equal(validateAssistantPayload({ message: 'a'.repeat(1001) }).ok, false);
  assert.equal(
    validateAssistantPayload({ message: 'Hello', history: 'invalid' }).ok,
    false
  );
  assert.equal(
    validateAssistantPayload({
      message: 'Hello',
      history: [{ role: 'system', text: 'bad' }],
    }).ok,
    false
  );
});

test('validateAssistantPayload accepts valid message and caps history to 12 turns', () => {
  const longHistory = Array.from({ length: 16 }, (_, idx) => ({
    role: idx % 2 === 0 ? ('user' as const) : ('assistant' as const),
    text: `Turn ${idx}`,
  }));
  const res = validateAssistantPayload({
    message: '  Tell me about v4c.ai  ',
    history: longHistory,
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.message, 'Tell me about v4c.ai');
    assert.equal(res.data.history.length, 12);
    assert.equal(res.data.history[0].text, 'Turn 4');
  }
});

test('buildConversationInput formats single-turn and multi-turn inputs cleanly', () => {
  assert.equal(buildConversationInput('What skills?', []), 'What skills?');
  const multi = buildConversationInput('What about Dataiku?', [
    { role: 'user', text: 'Where does he work?' },
    { role: 'assistant', text: 'He works at v4c.ai as a Data Scientist.' },
  ]);
  assert.match(multi, /Previous conversation:/);
  assert.match(multi, /Visitor: Where does he work\?/);
  assert.match(multi, /Visitor's new question: What about Dataiku\?/);
});
