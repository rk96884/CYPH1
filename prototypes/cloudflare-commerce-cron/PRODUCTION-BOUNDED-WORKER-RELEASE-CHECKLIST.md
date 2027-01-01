# Production bounded-commerce Worker release checklist

**Status: NOT APPROVED FOR PRODUCTION DEPLOYMENT OR PROCESSING.**  
This document records the controlled release path for the existing bounded Worker. It does not authorise deployment, create a Cron trigger, enable a consumer, or send customer communications.

## Current safe configuration

Use `wrangler.bounded-commerce.toml` as the only production-bound configuration:

- Worker name is deliberately `cyph1-bounded-commerce-disabled`.
- `workers_dev = false`; there is no public Workers.dev endpoint.
- There is no `[triggers]` section and no Cron schedule.
- The existing production Hyperdrive binding is present, but its connection is not opened while approval gates are false.
- All seven gates are explicitly `false`: worker enablement, owner authorization, launch safety approval, integration enablement, Hyperdrive TLS review, communications, and fulfilment.
- The HTTP handler returns 404.

Do not add a Cron trigger or change any gate as part of this release-preparation change.

## Build and bundle preflight

Run from the repository root:

```sh
npm ci
npm run build:runtime --workspace @cyph1/commerce-api
npx wrangler deploy --dry-run --config prototypes/cloudflare-commerce-cron/wrangler.bounded-commerce.toml
node --test prototypes/cloudflare-commerce-cron/bounded-commerce-entrypoint.test.mjs prototypes/cloudflare-commerce-cron/bounded-commerce-safeguards.test.mjs
```

The deploy dry-run is a bundle/configuration check only. Do not follow it with `wrangler deploy` until the separate deployment approval below has been granted. Confirm that the built runtime imports resolve and that the final bundle is within the account's current Worker size and CPU limits.

## Required evidence before any production deployment

1. **Hyperdrive transport:** Independently verify the production Hyperdrive origin TLS configuration and certificate validation. The API inventory alone does not prove this. Until evidence is recorded, keep `COMMERCE_HYPERDRIVE_TLS_REVIEWED=false`.
2. **Database identity:** Confirm the production Hyperdrive binding still targets `cyph1_commerce_production` and the restricted `cyph1_hyperdrive_prod_worker` principal. Configure `COMMERCE_DB_ROLE` to that exact role name as a Worker secret/variable. Never use a broad application or owner role.
3. **Communications:** Before enabling communications, confirm the dedicated Brevo credential is present as a Worker secret, the sender and reply-to identities are verified, and SPF/DKIM/DMARC plus bounce/blocked-recipient handling and monitoring are operational. A one-off test email does not prove the payment-to-email consumer path.
4. **Runtime compatibility:** Validate the built consumer bundle and `pg`/Hyperdrive behaviour against a disposable non-production database, including connection limits, transaction semantics, interruption, retries, duplicate invocation, and Cloudflare CPU/time limits. Do not use production customer data for this test.
5. **Operations:** Document alert ownership, failed/ambiguous-send review, replay/retry authority, and recovery steps. The Worker intentionally suppresses raw exception details and customer/provider data from logs; operational signals must still be sufficient to investigate safely.

## Controlled release sequence

1. Complete and record the evidence above. Keep all processing gates false.
2. Obtain explicit owner approval for a production deployment. Deployment approval is separate from approval to process communications or fulfilment.
3. If approved, deploy the disabled configuration only. Verify the Worker is private, has no Cron trigger, returns 404 over HTTP, and reports no processing activity.
4. Perform a separately approved database-identity-only verification before considering any consumer. Do not infer database identity from a successful bundle or deployment.
5. Communications and fulfilment require separate, explicit approvals. Enable only the selected consumer, only after its evidence is complete. Never enable both by default.
6. Add a schedule only after a separate launch decision, bounded-load review, monitoring verification, and explicit approval. Start with the smallest safe cadence and retain the one-item-per-consumer invocation bound.

## Checkout separation

This Worker release does not enable customer checkout. Keep the customer API's `CHECKOUT_HTTP_ENABLED=false` until the independent checkout launch checklist is complete and the owner explicitly authorises activation.
