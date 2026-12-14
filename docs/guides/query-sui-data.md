# Query Sui data through the SDK

Use high-level package facades for Aftermath data. Use `AftermathApi` helpers
for general Sui objects, dynamic fields, events, and transaction history.

This guide assumes that you installed `aftermath-ts-sdk` and its
`@mysten/sui` 3.x peer dependency. Replace the example object IDs and wallet
address with values that exist on the selected network.

## Create a low-level provider

The setup below includes the optional JSON-RPC client because the event and
transaction-history examples need it. Omit `jsonRpcClient` and the third
`AftermathApi` argument when you only use gRPC helpers. `@mysten/sui` 3 removed
`SuiJsonRpcClient` and public Sui fullnodes no longer serve JSON-RPC, so
`jsonRpcClient` is your own object that implements `SuiJsonRpcClientLike` for a
node that still serves it. Every method of `SuiJsonRpcClientLike` is optional:
implement only the ones the helpers you call need. See
[Write a JSON-RPC adapter](#write-a-json-rpc-adapter).

```ts
import {
	Aftermath,
	AftermathApi,
	type SuiJsonRpcClientLike,
	type SuiJsonRpcTypes,
} from "aftermath-ts-sdk";
import { SuiGrpcClient } from "@mysten/sui/grpc";

declare const jsonRpcClient: SuiJsonRpcClientLike;

const bootstrap = await Aftermath.create({ network: "MAINNET" });
const addresses = await bootstrap.getAddresses();
const fullnodeUrl = "https://fullnode.mainnet.sui.io:443";

const grpcClient = new SuiGrpcClient({
	network: "mainnet",
	baseUrl: fullnodeUrl,
});
const api = new AftermathApi(grpcClient, addresses, jsonRpcClient);
```

`AftermathApi` construction performs no network I/O. The helper methods do.
The address configuration and both clients must target the same network.

## Write a JSON-RPC adapter

`SuiJsonRpcClientLike` has three optional methods: `queryEvents` for
`Events().fetchCastEventsWithCursor`, `queryTransactionBlocks` for
`Transactions().fetchTransactionsWithCursor`, and `getLatestSuiSystemState` for
the deprecated `Sui().fetchSystemState`. This `fetch`-based adapter implements
only `queryEvents`:

```ts
import type { SuiJsonRpcClientLike, SuiJsonRpcTypes } from "aftermath-ts-sdk";

const jsonRpcUrl = "https://json-rpc.example.com";

const jsonRpcClient: SuiJsonRpcClientLike = {
	async queryEvents({ query, cursor, limit, order, signal }) {
		const response = await fetch(jsonRpcUrl, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: 1,
				method: "suix_queryEvents",
				params: [query, cursor ?? null, limit ?? null, order !== "ascending"],
			}),
			signal,
		});
		const body = (await response.json()) as {
			result?: SuiJsonRpcTypes.PaginatedEvents;
			error?: { message: string };
		};
		if (!response.ok || body.result === undefined) {
			throw new Error(
				body.error?.message ?? `JSON-RPC request failed: ${response.status}`
			);
		}
		return body.result;
	},
};
```

Replace `jsonRpcUrl` with a node that still serves Sui JSON-RPC. A helper whose
method the adapter does not implement throws `JsonRpcClientRequiredError`
before sending any request.

## Read an object through gRPC

Call `fetchObject` with an existing object ID:

```ts
const objectId = "0x2";
const object = await api.Objects().fetchObject({ objectId });

console.log(object.objectId, object.json);
```

The return value is a gRPC object view. It is not the JSON-RPC
`SuiObjectResponse` envelope, so read `object.json` instead of
`object.data.content.fields`. `fetchObject` requests the JSON view by default.
Set `withDisplay: true` when a caster or caller needs Display output:

```ts
const object = await api.Objects().fetchObject({
	objectId,
	withDisplay: true,
});
```

`fetchObject` throws a regular `Error` when the gRPC fullnode cannot return the
object. It does not return `undefined` for a missing object.

## Cast an object locally

Use `fetchCastObject` when the returned object must become an application type:

```ts
const castObject = await api.Objects().fetchCastObject({
	objectId,
	objectFromSuiObjectResponse: (object) => ({
		objectId: object.objectId,
		objectType: object.type,
	}),
});
```

The caster runs after the gRPC request. The caster receives the gRPC object view,
not a JSON-RPC response. Request `withDisplay: true` when the caster reads
Display fields.

## Read owned objects

Pass the owner address and an optional exact Move object type:

```ts
const walletAddress = "0x1";
const coinObjectType = "0x2::coin::Coin<0x2::sui::SUI>";

const coinObjects = await api.Objects().fetchOwnedObjects({
	walletAddress,
	objectType: coinObjectType,
});
```

`fetchOwnedObjects` follows gRPC pagination with a maximum request size of 50
objects and returns the accumulated object views. It does not return a cursor.
Use `fetchObjectsOfTypeOwnedByAddress` when you want the same exact-type query
with that method's name, or use a package facade when the SDK already provides
a typed caster.

## Read dynamic fields

Use `DynamicFields()` when no package facade owns the parent object's field:

```ts
const parentObjectId = "0x5";
const fieldPage = await api.DynamicFields().fetchDynamicFieldsOfTypeWithCursor({
	parentObjectId,
	limit: 50,
});

console.log(fieldPage.dynamicFields, fieldPage.nextCursor);
```

`limit` counts fields. `nextCursor` is a field object ID or `null`. Pass a
non-null cursor to the next request. Set `dynamicFieldType` to an exact Move
type string or to a predicate when you need a type filter.

To load a dynamic object field, convert the returned base64 BCS name to the
`Uint8Array` expected by gRPC:

```ts
import { fromBase64 } from "@mysten/sui/utils";

const field = fieldPage.dynamicFields[0];
if (field) {
	const fieldObject = await api.DynamicFields().fetchDynamicFieldObject({
		parentId: parentObjectId,
		name: {
			type: field.name.type,
			bcs: fromBase64(field.bcsName),
		},
	});
	console.log(fieldObject.objectId);
}
```

`fetchDynamicFieldObject` expects `name: { type, bcs }`. Do not pass the
JSON-RPC form `name: { type, value }`. Dynamic-field listing and object loading
use gRPC and can throw errors from the configured `SuiGrpcClient`.

## Read events with a JSON-RPC compatibility helper

`fetchCastEventsWithCursor` uses the optional JSON-RPC client. The gRPC
`client.core.listEvents` query exists, but it filters only by sender plus
emitting module or event type, pages with opaque string cursors instead of
`EventId`, and returns events without `parsedJson` or `timestampMs`, which this
helper's types and casters depend on:

```ts
const eventPage = await api.Events().fetchCastEventsWithCursor<
	SuiJsonRpcTypes.SuiEvent,
	{ type: string }
>({
	query: { MoveEventType: "0x2::module::Event" },
	eventFromEventOnChain: (event: SuiJsonRpcTypes.SuiEvent) => ({
		type: event.type,
	}),
	limit: 50,
});

console.log(eventPage.events, eventPage.nextCursor);
```

The JSON-RPC response types, such as `SuiEvent`, `EventId` and
`SuiTransactionBlockResponse`, are exported under the `SuiJsonRpcTypes`
namespace, so they do not clash with the `@mysten/sui` 3 types of the same name.
Replace the example event type with the fully qualified Move event type that
you want to query. `nextCursor` is an `EventId` or `null`. Pass it to the next
request until it is `null`. The helper converts the cursor's `eventSeq` to the
string form required by JSON-RPC.

## Read transaction history with a JSON-RPC compatibility helper

`fetchTransactionsWithCursor` queries transactions with the Sui JSON-RPC
filter type:

```ts
const transactionPage = await api.Transactions().fetchTransactionsWithCursor({
	query: {
		filter: { FromAddress: walletAddress },
	},
	limit: 50,
});

console.log(transactionPage.transactions, transactionPage.nextCursor);
```

The method requests input, effects, events, balance changes, and object changes
for each returned transaction. Its `nextCursor` is a transaction digest or
`null`. Pass that digest to the next request while it is not `null`.

The low-level `api.Wallet().fetchPastTransactions` method delegates to this
transaction helper. It also requires the optional JSON-RPC client. The
high-level `sdk.Wallet().getPastTransactions` method uses the Aftermath HTTP
API instead.

## Keep the transport boundary in mind

Object and dynamic-field helpers in this guide use `SuiGrpcClient`. The two
history helpers use the optional JSON-RPC client and are deprecated. If the
optional client, or the method a helper needs, is missing, the history helpers
throw `JsonRpcClientRequiredError` before making a request. Low-level faucet and SuiFrens event wrappers use the same optional
client. These low-level helpers do not normalize failures to
`AftermathTransportError` and do not accept an `AbortSignal`.

For Aftermath HTTP endpoints and their normalized transport errors, see
[Handle cancellation and transport errors](./handle-cancellation-and-errors.md).
