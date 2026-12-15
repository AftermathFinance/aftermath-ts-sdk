---
"aftermath-ts-sdk": minor
---

Final 6.x minor release.

- `@mysten/sui` 2.14.0 is the tested and recommended minimum. The peer range stays `>=2.0.0 <3.0.0`, but the SDK source has type errors against 2.0.0–2.11.x, and 2.12–2.13 fail parts of the SDK's test suite.
- Event and dynamic-field pagers (`fetchAllEvents`, `fetchEventsWithinTime`, `fetchAllDynamicFieldsOfType`, `fetchDynamicFieldsUntil`) now stop at an `undefined` cursor as well as `null`. Pages decoded from the Aftermath HTTP API carry `undefined`, which previously restarted pagination from the first page. Their page callbacks may return an `undefined` cursor, including under `exactOptionalPropertyTypes`, and `fetchDynamicFieldsUntil` returns `null`, not `undefined`, for the last page.
- Every pager stops when a page repeats the cursor it was requested with, and `fetchCastEventsWithCursor` / `fetchTransactionsWithCursor` return a `null` cursor whenever JSON-RPC reports `hasNextPage: false`, so a final page that echoes a cursor no longer loops.
- `FaucetApi.eventTypes` now name the `events` module, where the faucet package emits `MintedCoin<T>` and `AddedCoin<T>`; the `faucet` module matched no events. `fetchMintCoinEvents` and `fetchAddCoinEvents` now query that module, keep the matching generic events and skip pages without a match. `fetchSupportedCoins` now reads every page and no longer returns coin types with a doubled `0x` prefix.
- The JSON-RPC helpers removed in 7.0 are marked `@deprecated`: `Events().fetchCastEventsWithCursor`, `Transactions().fetchTransactionsWithCursor`, `Sui().fetchSystemState` with `AftermathApi.Sui()` and `AftermathApi.helpers.sui`, `AftermathApi.jsonRpcClient` and `requireJsonRpcClient`, `Wallet().fetchPastTransactions`, the Faucet event methods and `fetchSupportedCoins`, `fetchSubscribeToUserEvents`, and the whole SuiFrens surface, including the Faucet SuiFren-mint builders and addresses. Sui fullnodes no longer serve JSON-RPC, so these already fail against public nodes. Each JSDoc names its replacement, if any.
- aftermath-ts-sdk 7.x requires `@mysten/sui` 3. See the [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
