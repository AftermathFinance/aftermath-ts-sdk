import type {
	Aftermath,
	AftermathOptions,
	CoinMetadaWithInfo,
	DynamicFieldsWithCursor,
	EventsWithCursor,
	PerpetualsWsCandleResponseMessage,
	SerializedTransaction,
	SuiJsonRpcClientLike,
	TransactionsWithCursor,
} from "aftermath-ts-sdk";

// Compile against the built package declaration, without executing a consumer.
export interface PublishedContract {
	options: AftermathOptions;
	transaction: SerializedTransaction;
	candle: PerpetualsWsCandleResponseMessage;
	accessors: Pick<
		Aftermath,
		| "Auth"
		| "Coin"
		| "Dca"
		| "DynamicGas"
		| "Farms"
		| "Faucet"
		| "GasPools"
		| "LimitOrders"
		| "Multisig"
		| "NftAmm"
		| "Perpetuals"
		| "Pools"
		| "ReferralVault"
		| "Referrals"
		| "Rewards"
		| "Router"
		| "Staking"
		| "Sui"
		| "SuiFrens"
		| "UserData"
		| "Prices"
		| "Wallet"
	>;
}

type IsAny<T> = 0 extends 1 & T ? true : false;
type NotAny<T extends false> = T;

type LegacyQueryEvents = SuiJsonRpcClientLike["queryEvents"];
type LegacyQueryTransactions = SuiJsonRpcClientLike["queryTransactionBlocks"];
type LegacySystemState = SuiJsonRpcClientLike["getLatestSuiSystemState"];
type EventQuery = Parameters<LegacyQueryEvents>[0];
type EventPage = Awaited<ReturnType<LegacyQueryEvents>>;
type TransactionQuery = Parameters<LegacyQueryTransactions>[0];
type TransactionPage = Awaited<ReturnType<LegacyQueryTransactions>>;
type TransactionResponse = TransactionsWithCursor["transactions"][number];
type SystemState = Awaited<ReturnType<LegacySystemState>>;

export type JsonRpcShapesAreTyped = [
	NotAny<IsAny<CoinMetadaWithInfo>>,
	NotAny<IsAny<CoinMetadaWithInfo["decimals"]>>,
	NotAny<IsAny<EventsWithCursor<unknown>["nextCursor"]>>,
	NotAny<
		IsAny<NonNullable<EventsWithCursor<unknown>["nextCursor"]>["eventSeq"]>
	>,
	NotAny<IsAny<DynamicFieldsWithCursor["dynamicFields"][number]>>,
	NotAny<IsAny<DynamicFieldsWithCursor["dynamicFields"][number]["name"]>>,
	NotAny<IsAny<TransactionResponse>>,
	NotAny<IsAny<NonNullable<TransactionResponse["effects"]>>>,
	NotAny<IsAny<NonNullable<TransactionResponse["effects"]>["status"]>>,
	NotAny<IsAny<NonNullable<TransactionResponse["events"]>[number]>>,
	NotAny<IsAny<NonNullable<TransactionResponse["objectChanges"]>[number]>>,
	NotAny<IsAny<NonNullable<TransactionResponse["balanceChanges"]>[number]>>,
	NotAny<IsAny<EventQuery>>,
	NotAny<IsAny<EventQuery["query"]>>,
	NotAny<IsAny<EventQuery["cursor"]>>,
	NotAny<IsAny<EventQuery["order"]>>,
	NotAny<IsAny<EventPage>>,
	NotAny<IsAny<EventPage["data"][number]>>,
	NotAny<IsAny<EventPage["data"][number]["id"]>>,
	NotAny<IsAny<EventPage["nextCursor"]>>,
	NotAny<IsAny<TransactionQuery>>,
	NotAny<IsAny<TransactionQuery["filter"]>>,
	NotAny<IsAny<TransactionQuery["options"]>>,
	NotAny<IsAny<TransactionQuery["order"]>>,
	NotAny<IsAny<TransactionPage["data"][number]>>,
	NotAny<IsAny<SystemState>>,
	NotAny<IsAny<SystemState["activeValidators"][number]>>,
	NotAny<IsAny<SystemState["activeValidators"][number]["suiAddress"]>>,
	NotAny<IsAny<Parameters<LegacySystemState>[0]>>,
];
