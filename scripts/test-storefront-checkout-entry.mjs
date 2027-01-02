import assert from "node:assert/strict";
import test from "node:test";
import { access, readFile } from "node:fs/promises";

const productPage = await readFile(new URL("../dist/ipl-hair-removal/index.html", import.meta.url), "utf8");
const checkoutPageUrl = "/private-commerce/integration-test-fixture/";
const checkoutPagePath = new URL("../dist/private-commerce/integration-test-fixture/index.html", import.meta.url);
let checkoutFixtureBuilt = true;
try {
  await access(checkoutPagePath);
} catch {
  checkoutFixtureBuilt = false;
}

test("public product page exposes only the checkout journey built for this environment", () => {
  const links = [...productPage.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>Open staging test checkout<\/a>/g)];
  if (!checkoutFixtureBuilt) {
    assert.equal(links.length, 0, "the default retail build must omit the staging checkout entry");
    return;
  }

  assert.equal(links.length, 1);
  assert.equal(links[0][1], checkoutPageUrl);
  assert.match(productPage, /Staging test only: this uses a synthetic product and Mollie test mode\. No live payment or retail order\./);
  assert.doesNotMatch(productPage, /<form\b[^>]*data-private-checkout/i, "the product page must link to, not duplicate, the checkout form");

  return readFile(checkoutPagePath, "utf8").then(checkoutPage => {
    assert.match(checkoutPage, /name="quantity"[^>]*min="1"[^>]*max="3"[^>]*step="1"[^>]*required/);
    assert.match(checkoutPage, /data-api-url="https:\/\/private-api\.example"/);
    assert.match(checkoutPage, /Continue to Mollie test checkout/);
    assert.match(checkoutPage, /name="productSlug" value="integration-test-fixture"/);
  });
});

test("existing checkout client keeps quote and payment totals server-authoritative", async () => {
  const checkoutSource = await readFile(new URL("../src/pages/private-commerce/[slug].astro", import.meta.url), "utf8");
  assert.match(checkoutSource, /\/checkout\/quote/);
  assert.match(checkoutSource, /shippingQuoteRevision/);
  assert.match(checkoutSource, /expectedTotalMinor: confirmed\.totalMinor/);
  assert.match(checkoutSource, /\/checkout/);
});
