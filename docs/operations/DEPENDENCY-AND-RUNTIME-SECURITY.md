# Dependency and runtime security

**Status:** Automated engineering baseline; production runtime review outstanding  
**Last engineering update:** 1 January 2027

## Purpose

Keep third-party package and build-workflow risk visible without applying
unreviewed upgrades to a commerce system. This procedure covers npm packages,
GitHub Actions and the Node.js runtime used by GitHub and Render.

## Automated controls

- `npm ci` installs exactly the dependency graph recorded in
  `package-lock.json`; CI does not generate a replacement lockfile.
- `npm run audit:dependencies` fails for any production vulnerability, any new
  vulnerable package/advisory in the complete tree, or expiry of a specifically
  reviewed build-tool exception.
- The quality workflow runs the dependency audit before type checks, tests and
  the production build.
- Dependabot checks npm and GitHub Actions weekly. Minor and patch updates are
  grouped separately from major updates.
- The quality workflow has read-only repository permission and receives no
  commerce or deployment secrets.

An audit result is a triage signal, not proof that the application is secure.
It does not cover the operating system, managed database, Render base image,
Cloudflare service, browser extensions or external providers.

## Dependency update procedure

1. Review the package or action's official changelog, security advisory,
   maintenance status and required runtime version.
2. Identify whether it executes in the browser, build pipeline, customer
   runtime, operations runtime or database tooling.
3. Reject an update that introduces an unnecessary dependency, telemetry,
   post-install side effect, new secret requirement or expanded network access.
4. For a major update, document the migration and rollback impact; do not merge
   it as part of an unrelated change.
5. Run `npm ci`, `npm run check`, `npm run test:commerce`,
   `npm run test:staging-monitor`, `npm run test:customer-route-gates`,
   `npm run test:database-restore`, `npm run audit:commerce-security` and
   `npm run build`.
6. Review the lockfile diff for an unexpected package, registry, resolved source
   or lifecycle change.
7. Merge only after the normal review and quality workflow pass. Deploy through
   the source-controlled path and preserve the last known-good commit for
   rollback.

Dependabot must never be configured to auto-merge commerce dependency updates.

## Vulnerability triage

For each alert, record a privacy-safe advisory reference, affected package and
version, reachable component, severity, exploit conditions, decision owner and
target date. Do not include secrets, vulnerable endpoint details that would aid
abuse, or customer records in a public issue.

| Situation | Required action |
| --- | --- |
| Critical or known exploitation affecting a reachable runtime | Disable or isolate the affected capability, begin incident handling and apply a reviewed fix or mitigation immediately. |
| High vulnerability affecting a reachable runtime | Block release and prioritise a tested upgrade, patch or compensating control. |
| Moderate production vulnerability | Block release until fixed or an accountable security owner records a time-bounded exception. |
| Build-only or unreachable vulnerability | Confirm the reachability analysis, limit CI permissions and record the remediation decision. |
| No upstream fix | Remove/replace the dependency or document a time-bounded compensating control and monitoring plan. |

If personal data, credentials or payment integrity may have been affected,
follow `PERSONAL-DATA-INCIDENT-ESCALATION.md` and the relevant commerce outage
runbook rather than treating the alert as a routine upgrade.

## Runtime and platform review

Before production and after a material platform change:

- confirm GitHub Actions and both Render services use the approved Node.js major
  version and a currently supported patch release;
- confirm the Render build and start commands match the committed runbooks;
- review the Render deployment for an unexpected package-install script,
  executable or outbound service;
- review PostgreSQL major/minor support, maintenance notices and extensions;
- review Cloudflare, Render, payment and fulfilment provider security notices;
- confirm every service still has only the required environment variables and
  permissions;
- run the full quality workflow and staging health/readiness checks after the
  update;
- record reviewer, date, deployed commit and any accepted residual risk.

## Exception rule

An audit bypass must be specific, time-limited and approved by the accountable
security owner. Record the advisory, affected version, reachability evidence,
compensating control, expiry date and upgrade owner. Do not reduce the global
audit threshold to make one alert pass.


## Current evidence and remaining gates

On **1 January 2027**, the production dependency audit reported zero known
vulnerabilities following the migration of Astro, `@astrojs/sitemap` and
`sharp` into development dependencies.

The complete audit reported five vulnerable package entries in the Astro/SVGO
build-tool dependency chain:

- `astro` — moderate
- `svgo` — moderate
- `css-select` — high
- `css-what` — moderate
- `domutils` — high

These entries represent nine distinct advisories:

- GHSA-4x64-245j-54h4
- GHSA-2xp8-p559-r942
- GHSA-9j36-46c5-8qff
- GHSA-42h4-gpjh-8xhf
- GHSA-qx47-vpjg-465w
- GHSA-f3vc-4w2g-4762
- GHSA-5pwf-qwq7-cwxj
- GHSA-pvqx-4ghw-x6gp
- GHSA-67qx-9g9r-35qr

Astro 7.5.8 and SVGO 4.1.0 are the latest versions available at this review.
SVGO requires css-select 6 and css-what 7. The newer patched major versions
of the selector packages are outside those declared compatibility ranges.
The npm force-fix recommendation would downgrade Astro to 5.15.9 and is not
accepted as a safe remediation.

A temporary, narrowly matched exception accepts only the five named package
entries and nine advisory URLs. It permits moderate and high severity findings
only for those packages, rejects unexpected packages and advisories, and
continues to reject every production vulnerability.

The exception expires on **1 April 2027** and must be removed earlier if a
compatible upstream fix becomes available. This is a temporary engineering
risk acceptance, not confirmation that the vulnerabilities are harmless.

Validation recorded for the remediation branch:

- `npm ci` completed successfully.
- Production build completed, generating 18 pages.
- Astro checks completed with zero errors and zero warnings.
- Commerce tests: 294 passed, 3 skipped, zero failures.
- Dependency audit policy tests: 12 passed.
- Production dependency audit: zero vulnerabilities.
- Complete audit: nine explicitly accepted build-tool advisories.

The exception still requires an accountable security owner and approver to be
recorded before it can be considered formally approved.

The following remain launch gates:

- [ ] Record the accountable security owner and exception approver.
- [ ] Review the first Dependabot npm and GitHub Actions pull requests.
- [ ] Remove the temporary exception when compatible upstream fixes become
      available, and no later than 1 April 2027.
- [ ] Review deployed Render runtime and PostgreSQL maintenance configuration.
- [ ] Define a response target and backup owner for urgent alerts.
- [ ] Repeat the audit and runtime review immediately before production launch.
