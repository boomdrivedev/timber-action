import { test } from "node:test";
import { renderBindings, renderStoreBindings } from "./bindings.ts";

// The text as timber reads it, not as a JSON string.
const asText = { serializers: [(text: unknown) => String(text)] };

test("the bindings with one credential", (t) => {
  const text = renderBindings({
    registry: "ghcr.io/acme/timber",
    signer: "main",
    credentials: {
      onepassword: "/home/runner/work/_temp/timber-action-a1/credentials/onepassword",
    },
  });
  t.assert.snapshot(text, asText);
});

test("the bindings with no credential name no [credentials]", (t) => {
  const text = renderBindings({ registry: "ghcr.io/acme/timber", signer: "main", credentials: {} });
  t.assert.snapshot(text, asText);
});

test("each value is a TOML string, escaped", (t) => {
  const text = renderBindings({
    registry: 'registry.example.com:5000/acme/"timber"',
    signer: "main\\ci",
    credentials: { dash0: '/tmp/a "quoted"\\path\u0007/dash0' },
  });
  t.assert.snapshot(text, asText);
});

test("a push's bindings name the store alone", (t) => {
  t.assert.snapshot(renderStoreBindings("ghcr.io/acme/timber"), asText);
});

test("a push's registry is a TOML string, escaped", (t) => {
  t.assert.snapshot(renderStoreBindings('registry.example.com:5000/acme/"timber"\\x'), asText);
});
