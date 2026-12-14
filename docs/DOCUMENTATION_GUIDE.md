# SDK documentation guide

This repository documents the public TypeScript API in source JSDoc and uses
TypeDoc to publish the reference. Keep the source comments complete so editor
tooltips, generated declarations, and the published reference describe the same
API.

## Choose the right kind of documentation

- Use the README and package guides for tutorials and common workflows.
- Use focused guides for tasks such as configuring a client, building a
  transaction, handling pagination, or migrating from a deprecated method.
- Use JSDoc for reference facts about a class, method, type, constant, parameter,
  return value, field, error, and side effect.
- Use explanation pages for concepts that cross package boundaries, such as
  the high-level provider versus the low-level API, gRPC versus JSON-RPC, and
  transaction serialization.

Keep each page in one mode. Link to another page when a reader needs a different
mode.

## Write a public symbol's JSDoc

Start with one sentence that says what the symbol represents or does. Add only
the details a caller needs to use it correctly:

```ts
/**
 * Fetches the current balance for one coin type owned by an address.
 *
 * The returned value is a `bigint` in the coin's smallest unit. Pass the
 * optional `signal` to cancel the request before the server responds.
 *
 * @param inputs - The owner address and coin type to query.
 * @param signal - Optional caller-owned cancellation signal.
 * @returns The balance in the coin's smallest unit.
 * @throws `AftermathTransportError` when the request cannot be completed.
 */
```

Document these points when they apply:

- What each parameter means, including units, address formats, and ownership.
- What the return value contains, including whether numbers are `bigint`,
  `number`, or decimal strings.
- Whether a method performs network I/O, builds a transaction, or only computes
  a local value.
- Which client or configuration is required.
- Which errors a caller can handle and which input conditions cause them.
- Whether a method is deprecated, what replaces it, and whether behavior differs
  across networks or transport clients.
- A short `@example` for constructors, providers, transaction builders, and
  methods whose inputs are not obvious.

Document every public class, constructor, method, accessor, property, exported
type, interface, enum, enum member, constant, and interface field. Use the real
symbol name and the units from the implementation. Do not guess backend behavior
from a method name.

One exception: the Sui JSON-RPC response types in
`src/general/types/suiJsonRpcTypes.ts` are copied from `@mysten/sui` 2.16.0,
which no longer ships them, and keep only the upstream JSDoc. They live in the
`SuiJsonRpcTypes` namespace. The documentation audit descends into exported
namespaces and skips exactly the `SuiJsonRpcTypes` members listed in
`vendoredJsonRpcTypeNames` in `scripts/auditDocumentation.mjs`. Do not add
SDK-owned types to that list: the namespace itself, any new member, and any
other declaration in that file, such as `SuiJsonRpcClientLike`, must be
documented in full.

## Examples

Examples must compile against the current package shape. Prefer a complete
snippet that starts from an import and shows the relevant result:

```ts
import { Aftermath } from "aftermath-ts-sdk";

const sdk = await Aftermath.create({ network: "MAINNET" });
const pools = await sdk.Pools().getAllPools();
```

Use tabs inside code blocks when the example contains indented TypeScript. Keep
examples deterministic. Do not include private addresses, live secrets, or
unexplained placeholders that a reader could mistake for working values.

## Keep reference docs true

Run the documentation audit after source comments change:

```sh
bun run docs:audit
```

Run the strict audit before committing documentation:

```sh
bun run docs:audit:strict
```

Repeated declarations that TypeScript merges into one interface are checked as
one public symbol and one field per merged name. The audit still requires every
unique field in the merged public shape to have a comment.

Generate the HTML reference with:

```sh
bun run docs:generate
```

The generator reads `typedoc.json`, expands the `src/` entry point to cover the
active SDK source modules, and writes the generated site to `.docs-site/`.
Inactive placeholders are excluded in the same configuration. The output
directory is a local and CI build artifact; it is intentionally not committed
to the repository or included in the npm package. The public site includes only
the authored Markdown under `docs/guides/` and `docs/explanation/`.

`DOCUMENTATION_GUIDE.md` is maintainer documentation and is intentionally kept
out of the public site. Do not add it, research notes, investigation reports,
or other maintainer material to TypeDoc's `projectDocuments` list. Keep
point-in-time research outside the public repository when it contains internal
implementation details or stale conclusions.

Run the repository checks before committing documentation:

```sh
bun run docs:check-links
bun run docs:check-site
bun run package:check
```

The GitHub Actions documentation workflow runs the audit, TypeDoc generation,
link check, generated-site scope check, and package check for documentation pull
requests. On `main`, it
uploads `.docs-site/` as a Pages artifact and deploys it with the GitHub Pages
deployment action. Configure the final custom hostname in the repository's
Pages settings after the DNS record has been created; do not add credentials or
generated HTML to the repository for that configuration.

The default Pages address is
`https://aftermathfinance.github.io/aftermath-ts-sdk/`. For a custom subdomain,
create a DNS `CNAME` from that hostname to `AftermathFinance.github.io`, verify
the domain with GitHub, and then set the hostname under the repository's
**Settings > Pages > Custom domain**. Enable HTTPS after DNS validation
completes. The artifact-based workflow does not require a committed `CNAME`
file, which keeps the hostname configuration separate from generated output.

Run the strict audit before generation so a successful TypeDoc build cannot
hide an undocumented public source declaration. Review the generated output
and the source diff together. A generated page must not hide an undocumented
public symbol or claim a parameter, unit, endpoint, or error that the current
source does not support.

Use `README.md` for the first successful integration path. Keep package-specific
details close to the package they describe, and link from the README instead of
putting every reference table on the landing page.

## Perpetuals HTTP client types

When adding or changing Perpetuals account/vault HTTP client types in
`src/packages/perpetuals/perpetualsTypes.ts`, follow these conventions:

1. **Naming in docs.** Describe behavior in neutral SDK terms only (for
   example "perpetuals HTTP API", "TWAP order response"). Do not drop
   internal service names, ticket IDs, or project-tracker labels into
   comments, JSDoc, changesets, commits, or PR text.
2. **Branded scalars.** Use `Timestamp` for millisecond clocks (field names
   ending in `Ms`). Use existing brands/aliases where they fit (`ObjectId`,
   `MoveErrorCode`, `Bps`, etc.). Mark prices on TWAP create/read types are
   human-readable `number` values, matching stop-order trigger prices and
   public perpetuals market prices.
3. **Nullability.** Prefer `field?: T` (omit/undefined). Do not add `| null`
   on TWAP client response fields: SDK JSON decode converts JSON `null` to
   `undefined` (`Caller` / `Helpers.parseJsonWithBigint`). Only keep `| null`
   when a hard exception already used nearby requires a distinct cleared
   state that survives decode.
4. **Closed enums.** Prefer string unions for known response enums (for
   example `PerpetualsTwapOrderAction = "execute" | "finalize" | "cancel"`)
   instead of bare `string`.
5. **JSDoc.** Document every new or changed public type and every field in
   neutral SDK terms — no internal service or ticket name-drops.

