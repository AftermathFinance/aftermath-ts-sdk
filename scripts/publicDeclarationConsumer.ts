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
export const allCoins = (walletAddress: string, coinType: string) =>
	api.Coin().fetchAllCoins({ walletAddress, coinType });
export const objectBcs = (objectId: string) =>
	api.Objects().fetchObjectBcs(objectId);
export const dynamicFields = (parentObjectId: string) =>
	api.DynamicFields().fetchDynamicFieldsOfTypeWithCursor({ parentObjectId });
export const pastTransactions = (walletAddress: string) =>
	sdk.Wallet(walletAddress).getPastTransactions({});
export const firstTransactionEffects = async (walletAddress: string) =>
	(await pastTransactions(walletAddress)).transactions[0]?.effects;
export const eventOfType = (event: SuiJsonRpcTypes.SuiEvent) =>
	api.Events().fetchAllEvents({
		fetchEventsFunc: async () => ({ events: [event], nextCursor: null }),
	});
