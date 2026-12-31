const assert = require("node:assert/strict");
const test = require("node:test");
const { validateBody } = require("./validation");

function runValidation(validator, body) {
  let nextCalled = false;
  let statusCode = 200;
  let responseBody = null;
  const res = {
    status(code) { statusCode = code; return this; },
    json(value) { responseBody = value; return this; },
  };
  validator({ body }, res, () => { nextCalled = true; });
  return { nextCalled, statusCode, responseBody };
}

test("accepts a valid object with required identifiers", () => {
  const result = runValidation(validateBody({ requiredStrings: ["resumeId", "jobId"], maxStringLength: 128 }), { resumeId: "resume_12345678", jobId: "job_12345678" });
  assert.equal(result.nextCalled, true);
  assert.equal(result.statusCode, 200);
});

test("rejects missing, oversized, and malformed request values", () => {
  const validator = validateBody({ requiredStrings: ["resumeId"], maxStringLength: 12 });
  assert.equal(runValidation(validator, {}).statusCode, 400);
  assert.equal(runValidation(validator, { resumeId: "x".repeat(13) }).statusCode, 400);
  assert.equal(runValidation(validator, []).statusCode, 400);
});

test("validates array fields before invoking an AI handler", () => {
  const validator = validateBody({ arrayFields: ["answers"] });
  assert.equal(runValidation(validator, { answers: [] }).nextCalled, true);
  assert.equal(runValidation(validator, { answers: "not-an-array" }).statusCode, 400);
});
