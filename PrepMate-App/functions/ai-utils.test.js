const test = require("node:test");
const assert = require("node:assert/strict");
const { cleanDocumentText, isRetryableStatus, parseProviderJson, safeText } = require("./ai-utils");

test("redacts common direct contact details before AI processing", () => {
  const value = cleanDocumentText("Email me at sam@example.com or +1 (555) 123-4567. 12 Example Street. https://linkedin.com/in/sam-example");
  assert.doesNotMatch(value, /sam@example\.com|555\) 123-4567|linkedin\.com\/in/i);
  assert.match(value, /\[email removed\]/);
  assert.match(value, /\[phone removed\]/);
  assert.match(value, /\[profile link removed\]/);
});

test("bounds caller text and rejects malformed or non-object provider output", () => {
  assert.equal(safeText("  hello  ", 4), "hell");
  assert.deepEqual(parseProviderJson('{"ok":true}'), { ok: true });
  assert.throws(() => parseProviderJson("not json"));
  assert.throws(() => parseProviderJson("[]"));
});

test("retries only transient rate limit and server failures", () => {
  assert.equal(isRetryableStatus(429), true);
  assert.equal(isRetryableStatus(503), true);
  assert.equal(isRetryableStatus(401), false);
  assert.equal(isRetryableStatus(400), false);
});
