const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const app = require("./server");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  const closed = new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  server.closeAllConnections();
  await closed;
});

test("GET /health returns the service health payload", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.ok, true);
  assert.equal(payload.service, "prepmate-local-backend");
  assert.equal(typeof payload.port, "number");
});

test("protected API requests reject callers without a Firebase token", async () => {
  const response = await fetch(`${baseUrl}/api/usage`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: {
      code: "unauthenticated",
      message: "A Firebase ID token is required.",
    },
  });
});

test("interview progress endpoint rejects callers without a Firebase token", async () => {
  const response = await fetch(`${baseUrl}/api/interview/progress`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId: "12345678-1234-1234-1234-123456789abc" }),
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: {
      code: "unauthenticated",
      message: "A Firebase ID token is required.",
    },
  });
});
