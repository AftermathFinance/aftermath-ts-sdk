---
"aftermath-ts-sdk": major
---

Migrate to `@mysten/sui` 3. See the [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).

- The `@mysten/sui` peer range is now `>=3.0.0 <4.0.0`.
- Removed the JSON-RPC helpers (`Events().fetchCastEventsWithCursor`, `Transactions().fetchTransactionsWithCursor`, `Sui().fetchSystemState`, their wrappers and `fetchSubscribeToUserEvents`) and `AftermathApi`'s third constructor argument; use `client.core.listEvents` and `client.core.listTransactions`.
- Removed the retired SuiFrens surface. The faucet is now testnet-only and throws `FaucetNetworkError` on other networks.
- JSON-RPC types that SDK signatures use are exported under the `SuiJsonRpcTypes` namespace; `@mysten/sui/jsonRpc` types are `any` under v3.
- Serialization honours the client's `restrictedMoveCalls`, and `SuiGrpcClient` now sends binary gRPC-web by default.
