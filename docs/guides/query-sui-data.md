# Query Sui data through the SDK

Use high-level package facades for Aftermath data. Use `AftermathApi` helpers
for general Sui objects and dynamic fields, and the `SuiGrpcClient` directly
for events and transaction history.

This guide assumes that you installed `aftermath-ts-sdk` and its
`@mysten/sui` 3.x peer dependency. Replace the example object IDs and wallet
address with values that exist on the selected network.

## Create a low-level provider

```ts
import { Aftermath, AftermathApi } from "aftermath-ts-sdk";
import { SuiGrpcClient } from "@mysten/sui/grpc";

const bootstrap = await Aftermath.create({ network: "MAINNET" });
const addresses = await bootstrap.getAddresses();
const fullnodeUrl = "https://fullnode.mainnet.sui.io:443";

const grpcClient = new SuiGrpcClient({
	network: "mainnet",
	baseUrl: fullnodeUrl,
});
const api = new AftermathApi(grpcClient, addresses);
```

`AftermathApi` construction performs no network I/O. The helper methods do.
The address configuration and the client must target the same network.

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

## Read events

Query events from the fullnode with `client.core.listEvents`. Its filter takes
an `eventType` (a package, module, or fully qualified Move event type) or an
`emitModule`, optionally combined with a `sender`.

A fullnode serves only the checkpoints it retains. Public Sui fullnodes keep
about 14 days, and other operators choose their own window. A newest-first
query that reaches past that window throws "requested data below earliest
available", so bound it with `startCheckpoint`. For older history, query an
archive node or an indexer.

The node keeps pruning while you page: about 28 checkpoints every 8 to 10
seconds. Every page must reuse the same `startCheckpoint`, so a bound set
exactly at the lowest available checkpoint soon falls below it and a later
page throws. Start a margin above it instead. The example adds 2,000
checkpoints, a few minutes of history, which held through long paging runs. If
a later page still throws "requested data below earliest available", treat it
as the end of the retained history.

```ts
import { normalizeStructTag } from "@mysten/sui/utils";

const { response: serviceInfo } = await grpcClient.ledgerService.getServiceInfo(
	{}
);
const pruningMargin = 2000n;
const startCheckpoint =
	(serviceInfo.lowestAvailableCheckpoint ?? 0n) + pruningMargin;
const eventType = normalizeStructTag("0x2::module::Event");

const eventPage = await grpcClient.core.listEvents({
	filter: { eventType },
	order: "descending",
	startCheckpoint,
	limit: 50,
});

console.log(eventPage.events, eventPage.hasNextPage);

if (eventPage.hasNextPage) {
	const olderEvents = await grpcClient.core.listEvents({
		filter: { eventType },
		order: "descending",
		startCheckpoint,
		before: eventPage.endCursor,
		limit: 50,
	});
	console.log(olderEvents.events);
}
```

Replace the example event type with the Move event type that you want to
query. The filter needs full 64-hex addresses, so pass short forms such as
`0x2::…` through `normalizeStructTag`. Cursors are opaque strings that are
valid only for the query, including its `startCheckpoint`, that produced them. Each `EventEntry` carries the checkpoint and transaction digest
but no timestamp, and its `json` field is not the JSON-RPC `parsedJson`, so
the SDK's event casters do not accept it.

The SDK's JSON-RPC response types, such as `SuiEvent`, `EventId` and
`SuiTransactionBlockResponse`, are exported under the `SuiJsonRpcTypes`
namespace, so they do not clash with the `@mysten/sui` 3 types of the same
name.

## Read transaction history

Query a wallet's sent transactions with `client.core.listTransactions`. As with
events, start a newest-first query a margin above the node's lowest available
checkpoint, and use an archive node or an indexer for history older than the
node retains:

```ts
const { response: ledgerInfo } = await grpcClient.ledgerService.getServiceInfo(
	{}
);

const transactionPage = await grpcClient.core.listTransactions({
	filter: { sender: walletAddress },
	order: "descending",
	startCheckpoint: (ledgerInfo.lowestAvailableCheckpoint ?? 0n) + 2000n,
	include: { effects: true, events: true, balanceChanges: true },
	limit: 50,
});

console.log(transactionPage.transactions, transactionPage.endCursor);
```

Use `affectedAddress` instead of `sender` to include transactions that changed
the address's objects or balance. To read the next, older page, pass
`before: transactionPage.endCursor` with the same filter and `startCheckpoint`.

## Keep the transport boundary in mind

Every query in this guide uses `SuiGrpcClient`. These low-level helpers do not
normalize failures to `AftermathTransportError` and do not accept an
`AbortSignal`.

For Aftermath HTTP endpoints and their normalized transport errors, see
[Handle cancellation and transport errors](./handle-cancellation-and-errors.md).
