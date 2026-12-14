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

export type JsonRpcShapesAreTyped = [
	NotAny<IsAny<CoinMetadaWithInfo["decimals"]>>,
	NotAny<IsAny<EventsWithCursor<unknown>["nextCursor"]>>,
	NotAny<IsAny<DynamicFieldsWithCursor["dynamicFields"][number]>>,
	NotAny<IsAny<TransactionsWithCursor["transactions"][number]>>,
	NotAny<IsAny<Parameters<SuiJsonRpcClientLike["queryEvents"]>[0]>>,
	NotAny<
		IsAny<Awaited<ReturnType<SuiJsonRpcClientLike["getLatestSuiSystemState"]>>>
	>,
];
