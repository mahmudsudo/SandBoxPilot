import test from "node:test";
import assert from "node:assert/strict";
import { isWorkspaceAuthorized } from "../src/lib/auth.ts";

const variable = "SANDBOXPILOT_WORKER_TOKEN";

test("rejects requests when the server token is not configured", () => {
  const previous = process.env[variable];
  delete process.env[variable];
  try {
    assert.equal(isWorkspaceAuthorized(new Request("http://localhost", {
      headers: { authorization: "Bearer anything" }
    })), false);
  } finally {
    if (previous === undefined) delete process.env[variable];
    else process.env[variable] = previous;
  }
});

test("accepts the exact configured bearer token", () => {
  const previous = process.env[variable];
  process.env[variable] = "sandboxpilot-test-token";
  try {
    assert.equal(isWorkspaceAuthorized(new Request("http://localhost", {
      headers: { authorization: "Bearer sandboxpilot-test-token" }
    })), true);
  } finally {
    if (previous === undefined) delete process.env[variable];
    else process.env[variable] = previous;
  }
});

test("rejects missing, malformed, and incorrect bearer credentials", () => {
  const previous = process.env[variable];
  process.env[variable] = "sandboxpilot-test-token";
  try {
    for (const authorization of [null, "sandboxpilot-test-token", "Basic sandboxpilot-test-token", "Bearer wrong"]) {
      const headers = authorization ? { authorization } : {};
      assert.equal(isWorkspaceAuthorized(new Request("http://localhost", { headers })), false);
    }
  } finally {
    if (previous === undefined) delete process.env[variable];
    else process.env[variable] = previous;
  }
});
