---
"aftermath-ts-sdk": patch
---

Breaking: the SDK now requires `@mysten/sui` 3 (peer range `>=3.0.0 <4.0.0`). Consumers must upgrade `@mysten/sui` to `^3` together with this release; 2.x is no longer supported.

`@mysten/sui` 3 removed the JSON-RPC client, so `Aftermath.create()` no longer constructs one. The three legacy helpers that need JSON-RPC (`Events().fetchCastEventsWithCursor`, `Transactions().fetchTransactionsWithCursor`, and the deprecated `Sui().fetchSystemState`), and the wrappers that delegate to them, now throw a configuration error on a bootstrapped SDK. Public Sui fullnodes had already stopped serving JSON-RPC. To keep using them against a node that still serves JSON-RPC, pass an object implementing the new exported `SuiJsonRpcClientLike` type as `AftermathApi`'s third constructor argument. The error message now reads "requires a JSON-RPC client" instead of "requires a `SuiJsonRpcClient`".

The JSON-RPC response types that the SDK's public types are built on (`CoinMetadata`, `SuiEvent`, `EventId`, `SuiTransactionBlockResponse`, `DynamicFieldInfo`, `CoinStruct`, `SuiObjectResponse`, `SuiSystemStateSummary`, `SuiValidatorSummary`, `ValidatorsApy` and others) are now bundled with the SDK, because `@mysten/sui` 3 turns its own copies into `any`. Their shapes are unchanged.
