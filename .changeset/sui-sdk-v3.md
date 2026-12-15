---
"aftermath-ts-sdk": major
---

Migrate to `@mysten/sui` 3.

- The `@mysten/sui` peer range is now `>=3.0.0 <4.0.0`. Upgrade `@mysten/sui` to `^3` together with this release.
- `@mysten/sui` 3 removed `SuiJsonRpcClient`, so `Aftermath.create()` no longer builds a JSON-RPC client. The deprecated `Events().fetchCastEventsWithCursor`, `Transactions().fetchTransactionsWithCursor` and `Sui().fetchSystemState`, and the wrappers that call them, now need a `SuiJsonRpcClientLike` (each method optional) passed as `AftermathApi`'s third argument. Without one they throw the new `JsonRpcClientRequiredError`, which has `method` and `caller` fields.
- `AftermathApi`'s third constructor argument and `jsonRpcClient` property are now typed `SuiJsonRpcClientLike` instead of `SuiJsonRpcClient`. `AftermathApi.requireJsonRpcClient(caller)` is now `requireJsonRpcClient(caller, method)`: it takes the single `SuiJsonRpcClientLike` method you will call, such as `"queryEvents"`, and throws `JsonRpcClientRequiredError` if that method is missing. Replace `api.requireJsonRpcClient("label").queryEvents(params)` with `api.requireJsonRpcClient("label", "queryEvents").queryEvents(params)`.
- The JSON-RPC types (`SuiEvent`, `SuiTransactionBlockResponse`, `SuiSystemStateSummary`, `CoinStruct`, ...) ship with the SDK under the `SuiJsonRpcTypes` namespace. Replace `import type { SuiEvent } from "@mysten/sui/jsonRpc"` with `import type { SuiJsonRpcTypes } from "aftermath-ts-sdk"` and `SuiJsonRpcTypes.SuiEvent`. SDK signatures that used the `@mysten/sui/jsonRpc` types now use these copies, which have the same shapes as `@mysten/sui` 2.16 except that `SuiWithdrawFrom` adds a `senderAllowance` variant.
- `Transactions().fetchSetGasBudgetAndSerializeTx` and `DynamicGas().getUseDynamicGasForTx` serialize with the client's `restrictedMoveCalls`. By default this includes `0x2::address_alias`. A restricted call now rejects during serialization, so `getUseDynamicGasForTx` throws before sending its dynamic-gas request. Serialization can still make fullnode requests first, for example to resolve `coinWithBalance` or named packages.
- `SuiGrpcClient` now sends binary gRPC-web by default. For a proxy that only supports `application/grpc-web-text`, build the client with `format: "text"` and pass it via `Aftermath.create({ api: new AftermathApi(client, addresses) })`.
