---
"aftermath-ts-sdk": major
---

Breaking: the SDK now requires `@mysten/sui` 3 (peer range `>=3.0.0 <4.0.0`). Consumers must upgrade `@mysten/sui` to `^3` together with this release; 2.x is no longer supported.

`@mysten/sui` 3 removed the JSON-RPC client, so `Aftermath.create()` no longer constructs one. The three legacy helpers that need JSON-RPC (`Events().fetchCastEventsWithCursor`, `Transactions().fetchTransactionsWithCursor`, and the deprecated `Sui().fetchSystemState`), and the wrappers that delegate to them, now throw a configuration error on a bootstrapped SDK. Public Sui fullnodes had already stopped serving JSON-RPC. To keep using them against a node that still serves JSON-RPC, pass an object implementing the new exported `SuiJsonRpcClientLike` type as `AftermathApi`'s third constructor argument. The error message now reads "requires a JSON-RPC client" instead of "requires a `SuiJsonRpcClient`".

The JSON-RPC response types that the SDK's public types are built on (`CoinMetadata`, `SuiEvent`, `EventId`, `SuiTransactionBlockResponse`, `DynamicFieldInfo`, `CoinStruct`, `SuiObjectResponse`, `SuiSystemStateSummary`, `SuiValidatorSummary`, `ValidatorsApy` and others) are now bundled with the SDK, because `@mysten/sui` 3 turns its own copies into `any`. Their shapes are unchanged.

`Aftermath.create()` builds its `SuiGrpcClient` with `@mysten/sui` 3 defaults, which send gRPC-web in the binary format instead of base64 text. If a proxy in front of your fullnode only supports `application/grpc-web-text`, construct `new SuiGrpcClient({ network, baseUrl, format: "text" })` yourself, wrap it in `new AftermathApi(client, addresses)`, and pass that as `Aftermath.create({ api })`.

The JSON-RPC types are now exported from the package root, so consumers that emit declarations can name the return types of methods such as `Sui().getSystemState()` and `Staking().getValidatorApys()`. The bundled JSON-RPC client calls (`fetchCastEventsWithCursor`, `fetchTransactionsWithCursor`) now pass `order: "descending"` explicitly, matching the removed `SuiJsonRpcClient` default. `Transactions().fetchSetGasBudgetAndSerializeTx` and `DynamicGas().getUseDynamicGasForTx` serialize with the configured client's `restrictedMoveCalls`. For `DynamicGas`, that means the client of the `AftermathApi` the `Aftermath` instance was bootstrapped with: build a `SuiGrpcClient` with your `restrictedMoveCalls`, wrap it in `new AftermathApi(client, addresses)`, and call `(await Aftermath.create({ network, api })).DynamicGas()`. Without an `api`, the `@mysten/sui` default list applies.
