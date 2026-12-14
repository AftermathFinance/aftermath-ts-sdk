import type {
	Aftermath,
	AftermathApi,
	SuiJsonRpcTypes,
} from "aftermath-ts-sdk";

declare const sdk: Aftermath;
declare const api: AftermathApi;

export const systemState = () => sdk.Sui().getSystemState();
export const activeValidators = () => sdk.Staking().getActiveValidators();
export const firstValidator = async () =>
	(await sdk.Staking().getActiveValidators())[0];
export const validatorApys = () => sdk.Staking().getValidatorApys();
export const coinMetadata = (coin: string) => sdk.Coin().getCoinMetadata(coin);
export const legacySystemState = () => api.Sui().fetchSystemState();
export const allCoins = (walletAddress: string, coinType: string) =>
	api.Coin().fetchAllCoins({ walletAddress, coinType });
export const objectBcs = (objectId: string) =>
	api.Objects().fetchObjectBcs(objectId);
export const dynamicFields = (parentObjectId: string) =>
	api.DynamicFields().fetchDynamicFieldsOfTypeWithCursor({ parentObjectId });
export const transactions = () =>
	api.Transactions().fetchTransactionsWithCursor({ query: {} });
export const firstTransactionEffects = async () =>
	(await transactions()).transactions[0]?.effects;
export const events = () =>
	api.Events().fetchCastEventsWithCursor({
		query: { All: [] },
		eventFromEventOnChain: (event: SuiJsonRpcTypes.SuiEvent) => event,
	});
export const legacyClient = () => api.jsonRpcClient;
export const legacyEventPage = () =>
	api
		.requireJsonRpcClient("consumer", "queryEvents")
		.queryEvents({ query: { All: [] } });
