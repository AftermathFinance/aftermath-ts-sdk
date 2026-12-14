---
"aftermath-ts-sdk": major
---

Migrate to `@mysten/sui` 3.

- The `@mysten/sui` peer range is now `>=3.0.0 <4.0.0`. Upgrade `@mysten/sui` to `^3` together with this release.
- `@mysten/sui` 3 removed `SuiJsonRpcClient`, so `Aftermath.create()` no longer builds a JSON-RPC client. The deprecated `Events().fetchCastEventsWithCursor`, `Transactions().fetchTransactionsWithCursor` and `Sui().fetchSystemState`, and the wrappers that call them, now need a `SuiJsonRpcClientLike` (each method optional) passed as `AftermathApi`'s third argument. Without one they throw the new `JsonRpcClientRequiredError`, which has `method` and `caller` fields.
- The JSON-RPC types (`SuiEvent`, `SuiTransactionBlockResponse`, `SuiSystemStateSummary`, `CoinStruct`, ...) ship with the SDK under the `SuiJsonRpcTypes` namespace. Replace `import type { SuiEvent } from "@mysten/sui/jsonRpc"` with `import type { SuiJsonRpcTypes } from "aftermath-ts-sdk"` and `SuiJsonRpcTypes.SuiEvent`.
- `Transactions().fetchSetGasBudgetAndSerializeTx` and `DynamicGas().getUseDynamicGasForTx` serialize with the client's `restrictedMoveCalls`. By default this includes `0x2::address_alias`, and a restricted call now rejects locally, before any HTTP request.
- `SuiGrpcClient` now sends binary gRPC-web by default. For a proxy that only supports `application/grpc-web-text`, build the client with `format: "text"` and pass it via `Aftermath.create({ api: new AftermathApi(client, addresses) })`.
