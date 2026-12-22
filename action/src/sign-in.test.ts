import assert from "node:assert/strict";
import { test } from "node:test";
import { signIn } from "./sign-in.ts";
import type { Sent } from "./system.ts";
import { FakeSystem } from "./system.fake.ts";

const cloud = "https://app.timber.dev";
const tokens = "https://token.actions.example/x?api-version=2.0";
/** The address an identity token for the cloud is asked at. */
const tokenOf = (origin: string) => `${tokens}&audience=${encodeURIComponent(origin)}`;
const tradeOf = (origin: string) => `${origin}/ci/v2/sync-token`;

const said = (status: number, body: unknown): Sent => ({
  ok: true,
  status,
  text: typeof body === "string" ? body : JSON.stringify(body),
});
/** A 200 answer of the cloud that names this registry. */
const named = (registry: unknown): Sent =>
  said(200, {
    token: "sync-1",
    store: "timber_d1",
    expires_at: "2026-12-22T10:00:00Z",
    registry,
  });
const shop = { name: "ghcr.io/acme-inc", path: "shop", hosted: false };

/** A job whose identity tokens are id-1, id-2 and id-3, and whose cloud answers so in turn. */
function job(answers: readonly Sent[], env: Record<string, string> = {}, origin = cloud) {
  const fake = new FakeSystem({
    ACTIONS_ID_TOKEN_REQUEST_URL: tokens,
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: "id-bearer",
    ...env,
  });
  fake.answers.set(
    tokenOf(origin),
    ["id-1", "id-2", "id-3"].map((value) => said(200, { count: 1, value })),
  );
  fake.answers.set(tradeOf(origin), [...answers]);
  return fake;
}

const sign = (fake: FakeSystem) => signIn(fake, fake.environment(), "d1");
const sentTo = (fake: FakeSystem) => fake.actsOf("send").map((each) => each.url);

/** The words of a sign-in that is refused, which hold neither token. */
async function refusal(fake: FakeSystem): Promise<string> {
  const answer = await sign(fake);
  assert.ok(!answer.ok, "the sign-in was taken");
  assert.doesNotMatch(answer.words, /id-\d|sync-1|id-bearer/);
  return answer.words;
}

test("a job that sets no TIMBER_CLOUD signs in at timber's cloud, for its drive's store", async () => {
  const fake = job([named(shop)]);
  assert.ok((await sign(fake)).ok);
  assert.deepEqual(fake.acts, [
    {
      kind: "send",
      url: tokenOf(cloud),
      method: "GET",
      headers: { authorization: "Bearer id-bearer" },
      body: undefined,
    },
    {
      kind: "send",
      url: tradeOf(cloud),
      method: "POST",
      headers: { authorization: "Bearer id-1", "content-type": "application/json" },
      body: '{"store":"timber_d1"}',
    },
  ]);
});

test("TIMBER_CLOUD names the cloud's test copy, for the token's audience and the sign-in", async () => {
  const staging = "https://timber.codecorral.dev";
  const fake = job([named(shop)], { TIMBER_CLOUD: `${staging}/console/` }, staging);
  assert.ok((await sign(fake)).ok);
  assert.deepEqual(sentTo(fake), [tokenOf(staging), tradeOf(staging)]);
});

test("a TIMBER_CLOUD over plain http on a loopback host is taken", async () => {
  const local = "http://127.0.0.1:8787";
  const fake = job([named(shop)], { TIMBER_CLOUD: local }, local);
  assert.ok((await sign(fake)).ok);
});

test("a TIMBER_CLOUD that is no https origin is refused naming it, with nothing sent", async () => {
  for (const address of ["http://cloud.example", "ftp://cloud.example", "cloud.example"]) {
    const fake = job([named(shop)], { TIMBER_CLOUD: address });
    const words = await refusal(fake);
    assert.ok(words.includes("TIMBER_CLOUD") && words.includes(address), words);
    assert.deepEqual(fake.acts, []);
  }
});

test("the answer's name and path are the run's registry, whatever TIMBER_REGISTRY names", async () => {
  const fake = job([named(shop)], { TIMBER_REGISTRY: "ghcr.io/other/timber" });
  assert.deepEqual(await sign(fake), {
    ok: true,
    value: {
      registry: { host: "ghcr.io", root: "acme-inc/shop", address: "ghcr.io/acme-inc/shop" },
      hosted: false,
    },
  });
});

test("the cloud's own registry is answered as hosted", async () => {
  const answer = await sign(
    job([named({ name: "registry.timber.dev/acme", path: "shop", hosted: true })]),
  );
  assert.ok(answer.ok && answer.value.hosted);
  assert.equal(answer.value.registry.address, "registry.timber.dev/acme/shop");
});

test("an account that names no registry is refused naming the drive and the account's settings", async () => {
  assert.equal(
    await refusal(job([named(null)])),
    "the account of the drive d1 names no registry, so this job has none to publish to or read from: an owner names one in the account's settings at https://app.timber.dev, and then the job runs again",
  );
});

test("an answer with no registry is refused naming the cloud, and holds no token", async () => {
  const words = await refusal(job([named(undefined)]));
  assert.ok(words.includes(cloud) && words.includes("named no registry"), words);
});

test("an answer that is not JSON is refused naming the cloud, and holds none of it", async () => {
  const words = await refusal(job([said(200, "<html>sync-1</html>")]));
  assert.ok(words.includes(cloud) && words.includes("named no registry"), words);
});

test("a registry of no form is refused naming the cloud and the registry it gave", async () => {
  for (const registry of [
    { name: "https://ghcr.io/acme", path: "shop", hosted: false },
    { name: "ghcr.io/acme", path: "", hosted: false },
    { name: "ghcr.io/ac me", path: "shop", hosted: false },
    { name: "ghcr.io/acme", path: "shop" },
    { name: "ghcr.io/acme", path: "shop", hosted: false, region: "eu" },
    "ghcr.io/acme/shop",
    ["ghcr.io/acme", "shop"],
  ]) {
    const words = await refusal(job([named(registry)]));
    assert.ok(words.includes(cloud) && words.includes(JSON.stringify(registry)), words);
  }
});

test("the cloud's refusal is carried with its status, its check and its words", async () => {
  const fake = job([
    said(404, { refused: "store", words: "No drive of yours holds this repository." }),
  ]);
  const words = await refusal(fake);
  for (const part of ["404", "store", "No drive of yours holds this repository."])
    assert.ok(words.includes(part), words);
  assert.equal(fake.actsOf("wait").length, 0);
});

test("any other answer is refused naming the cloud and the status", async () => {
  const words = await refusal(job([said(500, "oops")]));
  assert.ok(words.includes(cloud) && words.includes("500"), words);
});

test("an identity token that GitHub does not give is refused naming its address and answer, with nothing sent to the cloud", async () => {
  const fake = job([named(shop)]);
  fake.answers.set(tokenOf(cloud), [said(500, "")]);
  const words = await refusal(fake);
  assert.ok(words.includes(tokens) && words.includes("500"), words);
  assert.deepEqual(sentTo(fake), [tokenOf(cloud)]);
});

test("a cloud that is busy once is asked again, with a new identity token", async () => {
  const fake = job([said(503, ""), named(shop)]);
  assert.ok((await sign(fake)).ok);
  assert.deepEqual(
    fake
      .actsOf("send")
      .filter((each) => each.url === tradeOf(cloud))
      .map((each) => each.headers.authorization),
    ["Bearer id-1", "Bearer id-2"],
  );
  assert.deepEqual(fake.actsOf("wait"), [{ kind: "wait", milliseconds: 2_000 }]);
});

test("a cloud that is busy three times fails naming it, its last answer and three tries", async () => {
  const fake = job([said(429, ""), said(502, ""), said(503, ""), named(shop)]);
  const words = await refusal(fake);
  for (const part of [cloud, "503", "three tries"]) assert.ok(words.includes(part), words);
  assert.deepEqual(
    fake.actsOf("wait").map((each) => each.milliseconds),
    [2_000, 5_000],
  );
});

test("a cloud that is not reached is asked three times, and its last words named", async () => {
  const words = await refusal(job([]));
  for (const part of [cloud, "no server", "three tries"]) assert.ok(words.includes(part), words);
});

test("each token is printed in its mask alone, and is in no file and no program", async () => {
  const fake = job([said(503, ""), named(shop)]);
  assert.ok((await sign(fake)).ok);
  assert.deepEqual(fake.printed, ["::add-mask::id-1", "::add-mask::id-2", "::add-mask::sync-1"]);
  assert.deepEqual(
    fake.acts.filter((act) => act.kind !== "send" && act.kind !== "wait"),
    [],
  );
});
