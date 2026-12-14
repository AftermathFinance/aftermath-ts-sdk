import type {
	Aftermath,
	AftermathApi,
	AftermathOptions,
	CoinMetadaWithInfo,
	DynamicFieldsWithCursor,
	JsonRpcClientRequiredError,
	EventsWithCursor,
	PerpetualsWsCandleResponseMessage,
	SerializedTransaction,
	SuiJsonRpcClientLike,
	SuiJsonRpcTypes,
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

type LegacyQueryEvents = NonNullable<SuiJsonRpcClientLike["queryEvents"]>;
type LegacyQueryTransactions = NonNullable<
	SuiJsonRpcClientLike["queryTransactionBlocks"]
>;
type LegacySystemState = NonNullable<
	SuiJsonRpcClientLike["getLatestSuiSystemState"]
>;
type EventQuery = Parameters<LegacyQueryEvents>[0];
type EventPage = Awaited<ReturnType<LegacyQueryEvents>>;
type TransactionQuery = Parameters<LegacyQueryTransactions>[0];
type TransactionPage = Awaited<ReturnType<LegacyQueryTransactions>>;
type TransactionResponse = TransactionsWithCursor["transactions"][number];
type SystemState = Awaited<ReturnType<LegacySystemState>>;

type Resolved<Method> = Method extends (...args: never[]) => infer Result
	? Awaited<Result>
	: never;
type StakingProvider = ReturnType<Aftermath["Staking"]>;
type SuiProvider = ReturnType<Aftermath["Sui"]>;
type CoinProvider = ReturnType<Aftermath["Coin"]>;
type ValidatorApys = Resolved<StakingProvider["getValidatorApys"]>;
type ActiveValidators = Resolved<StakingProvider["getActiveValidators"]>;
type PublicSystemState = Resolved<SuiProvider["getSystemState"]>;
type LegacyPublicSystemState = Resolved<
	ReturnType<AftermathApi["Sui"]>["fetchSystemState"]
>;
type CoinMetadataResult = Resolved<CoinProvider["getCoinMetadata"]>;
type AllCoins = Resolved<ReturnType<AftermathApi["Coin"]>["fetchAllCoins"]>;
type ObjectBcs = Resolved<
	ReturnType<AftermathApi["Objects"]>["fetchObjectBcs"]
>;
type DynamicFieldsPage = Resolved<
	ReturnType<
		AftermathApi["DynamicFields"]
	>["fetchDynamicFieldsOfTypeWithCursor"]
>;
type TransactionsPage = Resolved<
	ReturnType<AftermathApi["Transactions"]>["fetchTransactionsWithCursor"]
>;

export type JsonRpcClientRequiredErrorIsTyped = [
	NotAny<IsAny<JsonRpcClientRequiredError["method"]>>,
	NotAny<IsAny<JsonRpcClientRequiredError["caller"]>>,
];

export type NamespacedJsonRpcTypesAreTyped = [
	NotAny<IsAny<SuiJsonRpcTypes.SuiEvent>>,
	NotAny<IsAny<SuiJsonRpcTypes.SuiTransactionBlockResponse["digest"]>>,
	NotAny<IsAny<SuiJsonRpcTypes.SuiSystemStateSummary["activeValidators"]>>,
	NotAny<IsAny<SuiJsonRpcTypes.EventId["eventSeq"]>>,
	NotAny<IsAny<SuiJsonRpcTypes.SuiWithdrawFrom>>,
];

export type PublicMethodsAreTyped = [
	NotAny<IsAny<ValidatorApys>>,
	NotAny<IsAny<ValidatorApys["apys"][number]>>,
	NotAny<IsAny<ValidatorApys["apys"][number]["apy"]>>,
	NotAny<IsAny<ActiveValidators>>,
	NotAny<IsAny<ActiveValidators[number]>>,
	NotAny<IsAny<ActiveValidators[number]["suiAddress"]>>,
	NotAny<IsAny<PublicSystemState>>,
	NotAny<IsAny<PublicSystemState["activeValidators"][number]>>,
	NotAny<IsAny<LegacyPublicSystemState>>,
	NotAny<IsAny<LegacyPublicSystemState["activeValidators"][number]>>,
	NotAny<IsAny<CoinMetadataResult>>,
	NotAny<IsAny<CoinMetadataResult["decimals"]>>,
	NotAny<IsAny<AllCoins>>,
	NotAny<IsAny<AllCoins[number]>>,
	NotAny<IsAny<AllCoins[number]["balance"]>>,
	NotAny<IsAny<ObjectBcs>>,
	NotAny<IsAny<NonNullable<ObjectBcs["data"]>>>,
	NotAny<IsAny<NonNullable<ObjectBcs["data"]>["objectId"]>>,
	NotAny<IsAny<DynamicFieldsPage["dynamicFields"][number]>>,
	NotAny<IsAny<TransactionsPage["transactions"][number]>>,
];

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
