import { Transaction } from "@mysten/sui/transactions";
import { toBase64 } from "@mysten/sui/utils";

import type { AftermathApi } from "@sdk/general/providers/aftermathApi";
import { isAftermathTransportError } from "@sdk/general/utils/transportError";
import { RouterApi } from "@sdk/packages/router/api/routerApi";
import { RouterApiCasting } from "@sdk/packages/router/api/routerApiCasting";
import type { RouterTradeEventOnChain } from "@sdk/packages/router/api/routerApiCastingTypes";
import { Router } from "@sdk/packages/router/router";
import type {
	RouterCompleteTradeRoute,
	RouterProtocolName,
} from "@sdk/packages/router/routerTypes";

interface FetchCall {
	input: RequestInfo | URL;
	init?: RequestInit;
}

const BASE_URL = "https://sdk.test/";
const SUI = "0x2::sui::SUI";
const USDC = "0xabc::usdc::USDC";
const WALLET = "0x123";
const REFERRER = "0x456";
const FEE_RECIPIENT = "0xfee";
const CETUS_POOL = "0xcetus-pool";
const DEEPBOOK_POOL = "0xdeepbook-pool";
const ROUTER_UTILS_PACKAGE = "0xrouter-utils";
const TRADE_EVENT_TYPE = "0xrouter-utils::events::SwapCompletedEvent";

const EMPTY_SERIALIZED_TRANSACTION =
	'{"version":1,"expiration":null,"gasConfig":{},"inputs":[],"transactions":[]}';
/** Base64 `TransactionKind` for an empty transaction — what the API now returns. */
const EMPTY_TX_KIND = "AAAA";
/**
 * Stub of the provider `Router` uses to turn the caller's transaction into a
 * kind. The transactions here have no object inputs to resolve, so they build
 * without a client.
 */
const txKindApi = {
	Transactions: () => ({
		fetchBase64TxKindFromTx: ({ tx }: { tx: Transaction }) => txKindOf(tx),
	}),
} as unknown as ConstructorParameters<typeof Router>[1];

async function txKindOf(tx: Transaction): Promise<string> {
	return toBase64(await tx.build({ onlyTransactionKind: true }));
}

/** A caller's transaction whose one command yields the coin to swap. */
function transactionWithCoin() {
	const tx = new Transaction();
	const [coin] = tx.splitCoins(tx.gas, [1_000n]);
	return { tx, coin };
}
const PADDED_WALLET =
	"0x0000000000000000000000000000000000000000000000000000000000000123";

const routeResponseWire = {
	coinIn: {
		type: SUI,
		amount: "9007199254740993n",
		tradeFee: "17n",
	},
	coinOut: {
		type: USDC,
		amount: "12345678901234567890n",
		tradeFee: "23n",
	},
	spotPrice: 1.2345,
	routes: [
		{
			coinIn: {
				type: SUI,
				amount: "9007199254740993n",
				tradeFee: "17n",
			},
			coinOut: {
				type: USDC,
				amount: "12345678901234567890n",
				tradeFee: "23n",
			},
			spotPrice: 1.2345,
			portion: "1000000000000000000n",
			paths: [
				{
					protocolName: "Cetus" as RouterProtocolName,
					poolId: CETUS_POOL,
					poolMetadata: { protocol: "Cetus", tbData: { feeTier: 2000 } },
					coinIn: {
						type: SUI,
						amount: "4503599627370496n",
						tradeFee: "8n",
					},
					coinOut: {
						type: USDC,
						amount: "6172839456789012345n",
						tradeFee: "11n",
					},
					spotPrice: 1.2344,
				},
				{
					protocolName: "DeepBookV3" as RouterProtocolName,
					poolId: DEEPBOOK_POOL,
					poolMetadata: { protocol: "DeepBookV3", tbData: { takerFeeBps: 4 } },
					coinIn: {
						type: SUI,
						amount: "4503599627370497n",
						tradeFee: "9n",
					},
					coinOut: {
						type: USDC,
						amount: "6172839456789012346n",
						tradeFee: "12n",
					},
					spotPrice: 1.2346,
				},
			],
		},
	],
	netTradeFeePercentage: 0.003,
	referrer: REFERRER,
	externalFee: { recipient: FEE_RECIPIENT, feePercentage: 0.005 },
	slippage: 0.0125,
	feeBreakdown: [
		{
			recipient: FEE_RECIPIENT,
			coinType: SUI,
			amount: "45035996273704n",
			feePercentage: 0.005,
		},
	],
};

const completeRoute: RouterCompleteTradeRoute = {
	coinIn: {
		type: SUI,
		amount: 9007199254740993n,
		tradeFee: 17n,
	},
	coinOut: {
		type: USDC,
		amount: 12345678901234567890n,
		tradeFee: 23n,
	},
	spotPrice: 1.2345,
	routes: [
		{
			coinIn: {
				type: SUI,
				amount: 9007199254740993n,
				tradeFee: 17n,
			},
			coinOut: {
				type: USDC,
				amount: 12345678901234567890n,
				tradeFee: 23n,
			},
			spotPrice: 1.2345,
			portion: 1000000000000000000n,
			paths: [
				{
					protocolName: "Cetus",
					poolId: CETUS_POOL,
					poolMetadata: { protocol: "Cetus", tbData: { feeTier: 2000 } },
					coinIn: {
						type: SUI,
						amount: 4503599627370496n,
						tradeFee: 8n,
					},
					coinOut: {
						type: USDC,
						amount: 6172839456789012345n,
						tradeFee: 11n,
					},
					spotPrice: 1.2344,
				},
				{
					protocolName: "DeepBookV3",
					poolId: DEEPBOOK_POOL,
					poolMetadata: { protocol: "DeepBookV3", tbData: { takerFeeBps: 4 } },
					coinIn: {
						type: SUI,
						amount: 4503599627370497n,
						tradeFee: 9n,
					},
					coinOut: {
						type: USDC,
						amount: 6172839456789012346n,
						tradeFee: 12n,
					},
					spotPrice: 1.2346,
				},
			],
		},
	],
	netTradeFeePercentage: 0.003,
	referrer: REFERRER,
	externalFee: { recipient: FEE_RECIPIENT, feePercentage: 0.005 },
	slippage: 0.0125,
};

const eventResponseWire = [
	{
		type: TRADE_EVENT_TYPE,
		timestamp: 1_700_000_000_123,
		txnDigest: "digest-1",
		trader: WALLET,
		coinInType: SUI,
		coinInAmount: "9007199254740993n",
		coinOutType: USDC,
		coinOutAmount: "12345678901234567890n",
	},
	{
		type: TRADE_EVENT_TYPE,
		timestamp: null,
		txnDigest: "digest-2",
		trader: WALLET,
		coinInType: SUI,
		coinInAmount: "0n",
		coinOutType: USDC,
		coinOutAmount: "1n",
	},
];

const originalFetch = globalThis.fetch;

afterEach(() => {
	globalThis.fetch = originalFetch;
});

function installResponse(body: string, init: ResponseInit = {}): FetchCall[] {
	const calls: FetchCall[] = [];
	globalThis.fetch = ((input, requestInit) => {
		calls.push({ input, init: requestInit });
		return Promise.resolve(
			new Response(body, {
				status: 200,
				...init,
			})
		);
	}) as typeof fetch;
	return calls;
}

function installJsonResponse(
	payload: unknown,
	init?: ResponseInit
): FetchCall[] {
	return installResponse(JSON.stringify(payload), init);
}

function installRejectedFetch(error: unknown): FetchCall[] {
	const calls: FetchCall[] = [];
	globalThis.fetch = ((input, requestInit) => {
		calls.push({ input, init: requestInit });
		return Promise.reject(error);
	}) as typeof fetch;
	return calls;
}

function requestBody(calls: FetchCall[]): Record<string, unknown> {
	const body = calls[0]?.init?.body;
	if (typeof body !== "string") {
		throw new Error("expected a JSON request body");
	}
	return JSON.parse(body) as Record<string, unknown>;
}

describe("Router public HTTP seam", () => {
	it("exposes the documented fee constant", () => {
		expect(Router.constants.maxExternalFeePercentage).toBe(0.5);
	});

	it("maps volume and supported-coin reads to the router paths", async () => {
		const router = new Router({ baseUrl: BASE_URL, accessToken: "test-token" });

		const volumeCalls = installResponse("1234567.89");
		expect(await router.getVolume24hrs()).toBe(1_234_567.89);
		expect(volumeCalls[0]?.input).toBe(
			"https://sdk.test/api/router/v1/stats/volume"
		);
		expect(requestBody(volumeCalls)).toEqual({ durationMs: 86_400_000 });
		expect(volumeCalls[0]?.init).toMatchObject({
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: "Bearer test-token",
			},
			signal: undefined,
		});

		const supportedCoins = [SUI, USDC];
		const coinCalls = installJsonResponse({ supportedCoins });
		expect(await router.getSupportedCoins()).toEqual(supportedCoins);
		expect(coinCalls[0]?.input).toBe(
			"https://sdk.test/api/router/v1/supported-coins"
		);
		expect(coinCalls[0]?.init?.method).toBe("POST");
		expect(requestBody(coinCalls)).toEqual({});
	});

	it("filters the supported coins locally, ignoring case, and forwards the abort signal", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const signal = new AbortController().signal;
		const calls = installJsonResponse({ supportedCoins: [SUI, USDC] });

		expect(
			await router.searchSupportedCoins({ filter: "usdc" }, signal)
		).toEqual([USDC]);
		expect(calls[0]?.input).toBe(
			"https://sdk.test/api/router/v1/supported-coins"
		);
		expect(calls[0]?.init).toMatchObject({
			headers: { "Content-Type": "application/json" },
			signal,
		});
		expect(calls[0]?.init?.method).toBe("POST");

		installJsonResponse({ supportedCoins: [SUI, USDC] });
		expect(await router.searchSupportedCoins({ filter: "nope" })).toEqual([]);
	});

	it("maps an amount-in route and round-trips protocol, fee, and bigint fields", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const signal = new AbortController().signal;
		const calls = installJsonResponse(routeResponseWire);
		const input = {
			coinInType: SUI,
			coinOutType: USDC,
			coinInAmount: 9223372036854775807n,
			referrer: REFERRER,
			externalFee: { recipient: FEE_RECIPIENT, feePercentage: 0.5 },
			protocolBlacklist: ["Cetus", "DeepBookV3"] as RouterProtocolName[],
			poolBlacklist: [CETUS_POOL],
		};

		const result = await router.getCompleteTradeRouteGivenAmountIn(
			input,
			signal
		);

		expect(requestBody(calls)).toEqual({
			coinInType: SUI,
			coinOutType: USDC,
			amount: "9223372036854775807n",
			referrer: REFERRER,
			externalFee: { recipient: FEE_RECIPIENT, feePercentage: 0.5 },
			protocolBlacklist: ["Cetus", "DeepBookV3"],
			poolBlacklist: [CETUS_POOL],
		});
		expect(calls[0]?.input).toBe("https://sdk.test/api/router/v1/trade-route");
		expect(calls[0]?.init?.method).toBe("POST");
		expect(calls[0]?.init?.signal).toBe(signal);

		expect(result.coinIn).toEqual({
			type: SUI,
			amount: 9007199254740993n,
			tradeFee: 17n,
		});
		expect(result.coinOut.amount).toBe(12345678901234567890n);
		expect(result.routes[0]?.portion).toBe(1000000000000000000n);
		expect(result.routes[0]?.paths.map((path) => path.protocolName)).toEqual([
			"Cetus",
			"DeepBookV3",
		]);
		expect(result.routes[0]?.paths[0]?.poolMetadata).toEqual({
			protocol: "Cetus",
			tbData: { feeTier: 2000 },
		});
		expect(result.feeBreakdown).toEqual([
			{
				recipient: FEE_RECIPIENT,
				coinType: SUI,
				amount: 45035996273704n,
				feePercentage: 0.005,
			},
		]);
		expect(result.externalFee).toEqual({
			recipient: FEE_RECIPIENT,
			feePercentage: 0.005,
		});
	});

	it("sends only the fields of the method that was called", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const shared = {
			coinInType: SUI,
			coinOutType: USDC,
			exactOut: true,
			amount: 5n,
			txKind: "AAAA",
		};

		const amountInCalls = installJsonResponse(routeResponseWire);
		await router.getCompleteTradeRouteGivenAmountIn({
			...shared,
			coinInAmount: 1n,
			slippage: 0.01,
		} as Parameters<Router["getCompleteTradeRouteGivenAmountIn"]>[0]);
		expect(requestBody(amountInCalls)).toEqual({
			coinInType: SUI,
			coinOutType: USDC,
			amount: "1n",
		});

		const amountOutCalls = installJsonResponse(routeResponseWire);
		await router.getCompleteTradeRouteGivenAmountOut({
			...shared,
			exactOut: false,
			coinOutAmount: 2n,
			slippage: 0.01,
		} as Parameters<Router["getCompleteTradeRouteGivenAmountOut"]>[0]);
		expect(requestBody(amountOutCalls)).toEqual({
			coinInType: SUI,
			coinOutType: USDC,
			amount: "2n",
			exactOut: true,
			slippage: 0.01,
		});
	});

	it("passes a decoded quote back to the swap endpoint unchanged", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		installJsonResponse(routeResponseWire);
		const quote = await router.getCompleteTradeRouteGivenAmountIn({
			coinInType: SUI,
			coinOutType: USDC,
			coinInAmount: 9007199254740993n,
		});

		const calls = installJsonResponse({ txKind: EMPTY_TX_KIND });
		await router.getTransactionForCompleteTradeRoute({
			walletAddress: WALLET,
			completeRoute: quote,
			slippage: 0.01,
		});

		expect(requestBody(calls)).toEqual({
			walletAddress: WALLET,
			customRecipient: WALLET,
			completeRoute: routeResponseWire,
			slippage: 0.01,
		});
	});

	it("does not compose a standalone transaction onto another one", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const calls = installJsonResponse({ txKind: EMPTY_TX_KIND });
		const appendInputs = {
			walletAddress: WALLET,
			completeRoute,
			slippage: 0.01,
			txKind: "AQID",
			coinInId: { NestedResult: [0, 0] as [number, number] },
		};

		await router.getTransactionForCompleteTradeRoute(appendInputs);

		expect(requestBody(calls)).not.toHaveProperty("txKind");
		expect(requestBody(calls)).not.toHaveProperty("coinInId");
	});

	it("maps an amount-out route without dropping zero slippage or whitelist filters", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const calls = installJsonResponse({ ...routeResponseWire, slippage: 0 });

		const result = await router.getCompleteTradeRouteGivenAmountOut({
			coinInType: SUI,
			coinOutType: USDC,
			coinOutAmount: 1n,
			slippage: 0,
			protocolWhitelist: ["Aftermath", "Cetus"],
			poolWhitelist: [DEEPBOOK_POOL],
		});

		expect(requestBody(calls)).toEqual({
			coinInType: SUI,
			coinOutType: USDC,
			amount: "1n",
			exactOut: true,
			slippage: 0,
			protocolWhitelist: ["Aftermath", "Cetus"],
			poolWhitelist: [DEEPBOOK_POOL],
		});
		expect(result.slippage).toBe(0);
		expect(result.routes[0]?.paths[1]?.protocolName).toBe("DeepBookV3");
	});

	it("forwards the external fee of an amount-out route and of its swap", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const externalFee = { recipient: FEE_RECIPIENT, feePercentage: 0.01 };
		const { feeBreakdown: _, ...routeWithoutBreakdown } = routeResponseWire;
		const quoteCalls = installJsonResponse({
			...routeWithoutBreakdown,
			externalFee,
			slippage: 0.02,
		});

		const quote = await router.getCompleteTradeRouteGivenAmountOut({
			coinInType: SUI,
			coinOutType: USDC,
			coinOutAmount: 1n,
			slippage: 0.02,
			externalFee,
		});

		expect(requestBody(quoteCalls)).toEqual({
			coinInType: SUI,
			coinOutType: USDC,
			amount: "1n",
			exactOut: true,
			slippage: 0.02,
			externalFee,
		});
		expect(quote.externalFee).toEqual(externalFee);
		expect(quote.feeBreakdown).toBeUndefined();

		const swapCalls = installJsonResponse({ txKind: EMPTY_TX_KIND });
		await router.getTransactionForCompleteTradeRoute({
			walletAddress: WALLET,
			completeRoute: quote,
			slippage: 0.02,
		});
		expect(requestBody(swapCalls).completeRoute).toMatchObject({ externalFee });
	});

	it("builds a transaction request with bigint route fields and binds the wallet sender", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const calls = installJsonResponse({ txKind: EMPTY_TX_KIND });

		const tx = await router.getTransactionForCompleteTradeRoute({
			walletAddress: WALLET,
			completeRoute,
			slippage: 0.01,
			isSponsoredTx: true,
			customRecipient: "0xrecipient",
		});

		expect(calls[0]?.input).toBe(
			"https://sdk.test/api/router/v1/transactions/swap"
		);
		expect(requestBody(calls)).toMatchObject({
			walletAddress: WALLET,
			slippage: 0.01,
			isSponsoredTx: true,
			customRecipient: "0xrecipient",
		});
		const body = requestBody(calls);
		const serializedRoute = body.completeRoute as {
			coinIn: Record<string, unknown>;
			routes: {
				portion: string;
				paths: { protocolName: string }[];
			}[];
		};
		expect(serializedRoute.coinIn).toEqual({
			type: SUI,
			amount: "9007199254740993n",
			tradeFee: "17n",
		});
		expect(serializedRoute.routes[0].portion).toBe("1000000000000000000n");
		expect(
			serializedRoute.routes[0].paths.map((path) => path.protocolName)
		).toEqual(["Cetus", "DeepBookV3"]);

		expect(tx).toBeInstanceOf(Transaction);
		expect(tx.getData()).toEqual({
			version: 2,
			sender: PADDED_WALLET,
			expiration: null,
			gasData: { budget: null, price: null, owner: null, payment: null },
			inputs: [],
			commands: [],
		});
	});

	it("sends the output coin to the wallet unless another recipient is given", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const calls = installJsonResponse({ txKind: EMPTY_TX_KIND });

		await router.getTransactionForCompleteTradeRoute({
			walletAddress: WALLET,
			completeRoute,
			slippage: 0.01,
			customRecipient: undefined,
		});

		expect(requestBody(calls).customRecipient).toBe(WALLET);
	});

	it("appends to an existing transaction and returns a spendable output coin", async () => {
		const router = new Router({ baseUrl: BASE_URL }, txKindApi);
		const { tx: inputTx, coin } = transactionWithCoin();
		const inputData = inputTx.getData();
		const { tx: swapped, coin: coinIn } = transactionWithCoin();
		swapped.splitCoins(coinIn, [1n]);
		const calls = installJsonResponse({
			txKind: await txKindOf(swapped),
			coinOutId: { NestedResult: [1, 0] },
		});

		const { tx, coinOutId } = await router.addTransactionForCompleteTradeRoute({
			tx: inputTx,
			walletAddress: WALLET,
			completeRoute,
			slippage: 0.01,
			coinInId: coin,
			customRecipient: REFERRER,
		});

		expect(calls[0]?.input).toBe(
			"https://sdk.test/api/router/v1/transactions/swap"
		);
		const { completeRoute: _route, ...body } = requestBody(calls);
		expect(body).toEqual({
			walletAddress: WALLET,
			slippage: 0.01,
			txKind: await txKindOf(inputTx),
			coinInId: { $kind: "NestedResult", NestedResult: [0, 0] },
		});
		expect(inputTx.getData()).toEqual(inputData);

		if (coinOutId === undefined) {
			throw new Error("expected the output coin");
		}
		tx.transferObjects([coinOutId], PADDED_WALLET);
		const composed = Transaction.fromKind(await txKindOf(tx)).getData();
		expect(composed.commands.map((command) => command.$kind)).toEqual([
			"SplitCoins",
			"SplitCoins",
			"TransferObjects",
		]);
		expect(composed.commands[2]?.TransferObjects?.objects).toEqual([
			{ $kind: "NestedResult", NestedResult: [1, 0] },
		]);
	});

	it("keeps the deprecated builders on the unversioned endpoints", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const tradeCalls = installJsonResponse(EMPTY_SERIALIZED_TRANSACTION);

		const tx = await router.getTransactionForCompleteTradeRouteDeprecated({
			walletAddress: WALLET,
			completeRoute,
			slippage: 0.01,
		});

		expect(tradeCalls[0]?.input).toBe(
			"https://sdk.test/api/router/transactions/trade"
		);
		expect(tx.getData().sender).toBe(PADDED_WALLET);
		expect(tx.getData().gasData).toEqual({
			budget: null,
			price: null,
			owner: null,
			payment: null,
		});

		const inputTx = new Transaction();
		const serializedInputTx = inputTx.serialize();
		const addCalls = installJsonResponse({
			tx: EMPTY_SERIALIZED_TRANSACTION,
			coinOutId: { NestedResult: [2, 1] },
		});

		// No `AftermathApi` supplied: the deprecated path must not need one.
		const result = await router.addTransactionForCompleteTradeRouteDeprecated({
			tx: inputTx,
			walletAddress: WALLET,
			completeRoute,
			slippage: 0.01,
		});

		expect(addCalls[0]?.input).toBe(
			"https://sdk.test/api/router/transactions/add-trade"
		);
		expect(requestBody(addCalls)).toMatchObject({
			serializedTx: serializedInputTx,
		});
		expect(requestBody(addCalls)).not.toHaveProperty("txKind");
		expect(result.coinOutId).toEqual({ NestedResult: [2, 1] });
	});

	it("maps indexer events and advances a full page cursor", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		const calls = installJsonResponse(eventResponseWire);

		const result = await router.getInteractionEvents({
			walletAddress: WALLET,
			cursor: 5,
			limit: 2,
		});

		expect(calls[0]?.input).toBe(
			"https://sdk.test/api/router/v1/events-by-user"
		);
		expect(requestBody(calls)).toEqual({
			walletAddress: WALLET,
			cursor: 5,
			limit: 2,
		});
		expect(result.nextCursor).toBe(7);
		expect(result.events[0]).toEqual({
			type: TRADE_EVENT_TYPE,
			timestamp: 1_700_000_000_123,
			txnDigest: "digest-1",
			trader: WALLET,
			coinInType: SUI,
			coinInAmount: 9007199254740993n,
			coinOutType: USDC,
			coinOutAmount: 12345678901234567890n,
		});
		expect(result.events[1]?.timestamp).toBeUndefined();
		expect(result.events[1]?.coinInAmount).toBe(0n);
	});

	it("ends a short page, with or without an explicit limit", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		installJsonResponse([eventResponseWire[0]]);
		expect(
			(
				await router.getInteractionEvents({
					walletAddress: WALLET,
					cursor: 5,
					limit: 10,
				})
			).nextCursor
		).toBeUndefined();

		const calls = installJsonResponse(eventResponseWire);
		expect(
			(await router.getInteractionEvents({ walletAddress: WALLET })).nextCursor
		).toBeUndefined();
		expect(requestBody(calls)).toEqual({ walletAddress: WALLET, limit: 256 });
	});

	it("surfaces the API's rejection of a zero page limit", async () => {
		const router = new Router({ baseUrl: BASE_URL });
		installJsonResponse("Error 10015: limit must be between 1 and 1000", {
			status: 400,
		});

		await expect(
			router.getInteractionEvents({ walletAddress: WALLET, limit: 0 })
		).rejects.toMatchObject({
			kind: "http",
			status: 400,
			message: expect.stringContaining("Error 10015"),
		});
	});
});

describe("Router transport failures", () => {
	const router = () => new Router({ baseUrl: BASE_URL });

	it("classifies HTTP failures and preserves status and retry metadata", async () => {
		installResponse("busy", {
			status: 429,
			statusText: "Too Many Requests",
			headers: { "Retry-After": "2" },
		});

		const error = await router()
			.getVolume24hrs()
			.catch((value: unknown) => value);
		expect(isAftermathTransportError(error)).toBe(true);
		if (!isAftermathTransportError(error)) {
			return;
		}
		expect(error.kind).toBe("http");
		expect(error.status).toBe(429);
		expect(error.retryAfterMs).toBe(2000);
		expect(error.message).toBe("HTTP 429 Too Many Requests: busy");
	});

	it("classifies malformed successful responses as decode failures", async () => {
		installResponse("{not-json");

		await expect(router().getSupportedCoins()).rejects.toMatchObject({
			kind: "decode",
		});
	});

	it("classifies a rejected boundary fetch as a network failure", async () => {
		installRejectedFetch(new Error("socket offline"));

		await expect(router().getVolume24hrs()).rejects.toMatchObject({
			kind: "network",
			message: "socket offline",
		});
	});

	it("classifies an aborted request and still forwards its signal", async () => {
		const controller = new AbortController();
		controller.abort();
		const calls = installRejectedFetch(new Error("request stopped"));

		await expect(
			router().searchSupportedCoins({ filter: "SUI" }, controller.signal)
		).rejects.toMatchObject({
			kind: "abort",
			abortSource: "caller",
		});
		expect(calls[0]?.init?.signal).toBe(controller.signal);
	});

	it("reports missing API configuration before making a fetch call", async () => {
		await expect(new Router().getVolume24hrs()).rejects.toMatchObject({
			kind: "network",
			message: "no apiBaseUrl: unable to fetch data",
		});
	});
});

describe("RouterApi provider boundary", () => {
	const addresses = { packages: { utils: ROUTER_UTILS_PACKAGE } };

	it("rejects construction when router addresses are missing", () => {
		expect(
			() => new RouterApi({ addresses: {} } as unknown as AftermathApi)
		).toThrow("not all required addresses have been set in provider");
	});

	it("derives event types and exposes the complete router Move error table", () => {
		const routerApi = new RouterApi({
			addresses: { router: addresses },
		} as unknown as AftermathApi);

		expect(RouterApi.constants).toEqual({
			moduleNames: {
				router: "router",
				events: "events",
				protocolFee: "protocol_fee",
				version: "version",
				admin: "admin",
			},
			eventNames: { routerTrade: "SwapCompletedEvent" },
		});
		expect(routerApi.addresses).toBe(addresses);
		expect(routerApi.eventTypes).toEqual({ routerTrade: TRADE_EVENT_TYPE });
		expect(routerApi.moveErrors).toEqual({
			[ROUTER_UTILS_PACKAGE]: {
				protocol_fee: {
					1: "Protocol Fee Config Already Created",
					2: "Bad Epoch",
					3: "Not Normalized",
				},
				router: {
					0: "Not Authorized",
					1: "Invalid Coin In",
					2: "Invalid Coin Out",
					4: "Invalid Previous Swap",
					5: "Invalid Slippage",
					6: "No Fees Paid",
				},
				version: { 0: "Invalid Version" },
				admin: {
					0: "Not Authorized",
					1: "Already Authorized",
				},
			},
		});
	});
});

describe("RouterApiCasting.routerTradeEventFromOnChain", () => {
	const onChainEvent: RouterTradeEventOnChain = {
		id: { txDigest: "digest-1", eventSeq: "0" },
		packageId: ROUTER_UTILS_PACKAGE,
		transactionModule: "events",
		sender: WALLET,
		type: TRADE_EVENT_TYPE,
		parsedJson: {
			swapper: WALLET,
			type_in: SUI,
			amount_in: "9007199254740993",
			type_out: USDC,
			amount_out: "12345678901234567890",
			router_fee: "0",
			router_fee_recipient: FEE_RECIPIENT,
		},
		bcs: "",
		timestampMs: "1700000000123",
	};

	it("casts string bigint amounts and string timestamps without losing precision", () => {
		expect(RouterApiCasting.routerTradeEventFromOnChain(onChainEvent)).toEqual({
			trader: WALLET,
			coinInType: SUI,
			coinInAmount: 9007199254740993n,
			coinOutType: USDC,
			coinOutAmount: 12345678901234567890n,
			timestamp: 1_700_000_000_123,
			txnDigest: "digest-1",
			type: TRADE_EVENT_TYPE,
		});
	});

	it("converts numeric timestamps and exposes invalid bigint input as an error", () => {
		expect(
			RouterApiCasting.routerTradeEventFromOnChain({
				...onChainEvent,
				timestampMs: 1_700_000_000_123,
			}).timestamp
		).toBe(1_700_000_000_123);

		expect(() =>
			RouterApiCasting.routerTradeEventFromOnChain({
				...onChainEvent,
				parsedJson: { ...onChainEvent.parsedJson, amount_in: "not-a-bigint" },
			})
		).toThrow();
	});

	it("returns NaN for an absent on-chain timestamp rather than inventing a value", () => {
		const event = RouterApiCasting.routerTradeEventFromOnChain({
			...onChainEvent,
			timestampMs: undefined,
		});

		expect(event.timestamp).toBeNaN();
	});
});
