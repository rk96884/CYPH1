
import assert from "node:assert/strict";
import test from "node:test";
import { evaluateDependencyAudits } from "./audit-dependencies.mjs";

const clean = {
  vulnerabilities: {},
  metadata: { vulnerabilities: { total: 0 } },
};

const advisoryUrls = [
  "https://github.com/advisories/GHSA-4x64-245j-54h4",
  "https://github.com/advisories/GHSA-2xp8-p559-r942",
  "https://github.com/advisories/GHSA-9j36-46c5-8qff",
  "https://github.com/advisories/GHSA-42h4-gpjh-8xhf",
  "https://github.com/advisories/GHSA-qx47-vpjg-465w",
  "https://github.com/advisories/GHSA-f3vc-4w2g-4762",
  "https://github.com/advisories/GHSA-5pwf-qwq7-cwxj",
  "https://github.com/advisories/GHSA-pvqx-4ghw-x6gp",
  "https://github.com/advisories/GHSA-67qx-9g9r-35qr",
];

const approved = {
  vulnerabilities: {
    astro: { severity: "moderate", via: ["svgo"] },
    svgo: { severity: "moderate", via: ["css-select", "css-what"] },
    "css-select": { severity: "high", via: ["css-what", "domutils"] },
    "css-what": {
      severity: "moderate",
      via: advisoryUrls.slice(0, 3).map((url) => ({ url })),
    },
    domutils: {
      severity: "high",
      via: advisoryUrls.slice(3).map((url) => ({ url })),
    },
  },
};

const expiry = Date.parse("2027-04-01T00:00:00Z");
const beforeExpiry = expiry - 1;

test("clean production and complete audits pass without an exception", () => {
  assert.deepEqual(
    evaluateDependencyAudits({ production: clean, complete: clean }),
    { exception: false, advisories: 0 },
  );
});

test("the exact nine-advisory Astro build-tool chain is temporarily accepted", () => {
  assert.deepEqual(
    evaluateDependencyAudits({
      production: clean,
      complete: approved,
      now: beforeExpiry,
    }),
    { exception: true, advisories: 9 },
  );
});

test("production vulnerabilities are rejected even when the exception is active", () => {
  assert.throws(
    () => evaluateDependencyAudits({
      production: {
        metadata: { vulnerabilities: { total: 1 } },
      },
      complete: approved,
      now: beforeExpiry,
    }),
    /Production dependency audit/,
  );
});

test("unexpected vulnerable packages are rejected", () => {
  assert.throws(
    () => evaluateDependencyAudits({
      production: clean,
      complete: {
        vulnerabilities: {
          ...approved.vulnerabilities,
          unexpected: { severity: "high", via: [] },
        },
      },
      now: beforeExpiry,
    }),
    /unapproved vulnerable packages/,
  );
});

test("unexpected moderate advisories are rejected", () => {
  const altered = structuredClone(approved);
  altered.vulnerabilities["css-what"].via[0].url =
    "https://github.com/advisories/GHSA-unapproved";

  assert.throws(
    () => evaluateDependencyAudits({
      production: clean,
      complete: altered,
      now: beforeExpiry,
    }),
    /approved build-tool advisory set/,
  );
});

test("unexpected high advisories are rejected", () => {
  const altered = structuredClone(approved);
  altered.vulnerabilities.domutils.via[0].url =
    "https://github.com/advisories/GHSA-unapproved-high";

  assert.throws(
    () => evaluateDependencyAudits({
      production: clean,
      complete: altered,
      now: beforeExpiry,
    }),
    /approved build-tool advisory set/,
  );
});

test("unapproved severities are rejected", () => {
  const altered = structuredClone(approved);
  altered.vulnerabilities.astro.severity = "critical";

  assert.throws(
    () => evaluateDependencyAudits({
      production: clean,
      complete: altered,
      now: beforeExpiry,
    }),
    /unapproved severity/,
  );
});

test("missing advisories are rejected", () => {
  const altered = structuredClone(approved);
  altered.vulnerabilities["css-what"].via.pop();

  assert.throws(
    () => evaluateDependencyAudits({
      production: clean,
      complete: altered,
      now: beforeExpiry,
    }),
    /approved build-tool advisory set/,
  );
});

test("the exception is accepted immediately before expiry", () => {
  assert.deepEqual(
    evaluateDependencyAudits({
      production: clean,
      complete: approved,
      now: expiry - 1,
    }),
    { exception: true, advisories: 9 },
  );
});

test("the exception is rejected at the expiry boundary", () => {
  assert.throws(
    () => evaluateDependencyAudits({
      production: clean,
      complete: approved,
      now: expiry,
    }),
    /exception has expired/,
  );
});

test("the exception is rejected after expiry", () => {
  assert.throws(
    () => evaluateDependencyAudits({
      production: clean,
      complete: approved,
      now: expiry + 1,
    }),
    /exception has expired/,
  );
});

test("clean audits continue to pass after the exception expires", () => {
  assert.deepEqual(
    evaluateDependencyAudits({
      production: clean,
      complete: clean,
      now: expiry + 1,
    }),
    { exception: false, advisories: 0 },
  );
});
