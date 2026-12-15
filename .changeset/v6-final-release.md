---
"aftermath-ts-sdk": minor
---

Final 6.x minor release.

- Event and dynamic-field pagers (`fetchAllEvents`, `fetchEventsWithinTime`, `fetchAllDynamicFieldsOfType`, `fetchDynamicFieldsUntil`) now stop at an `undefined` cursor as well as `null`. Pages decoded from the Aftermath HTTP API carry `undefined`, which previously restarted pagination from the first page.
- The JSON-RPC helpers removed in 7.0 are marked `@deprecated`: `Events().fetchCastEventsWithCursor`, `Transactions().fetchTransactionsWithCursor`, `Sui().fetchSystemState` and the `AftermathApi.Sui()` accessor, `AftermathApi.jsonRpcClient` and `requireJsonRpcClient`, `Wallet().fetchPastTransactions`, the Faucet event methods and `fetchSupportedCoins`, `fetchSubscribeToUserEvents`, and the whole SuiFrens surface, including the Faucet SuiFren-mint builders. Sui fullnodes no longer serve JSON-RPC, so these already fail against public nodes. Each JSDoc names its replacement, if any.
- The `@mysten/sui` peer range is now `>=2.14.0 <3.0.0`, the lowest version the SDK type-checks, builds and passes its tests against.
- aftermath-ts-sdk 7.x requires `@mysten/sui` 3. See the [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
