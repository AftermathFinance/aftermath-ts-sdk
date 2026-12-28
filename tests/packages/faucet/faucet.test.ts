import {
	API_BASE_URL,
	asyncMock,
	commands,
	describe,
	EventsApiHelpers,
	expect,
	Faucet,
	FaucetApi,
	FaucetApiCasting,
	FULL_ONE,
	FULL_SUI,
	fakeApi,
	installJsonFetch,
	it,
	jest,
	makeEvent,
	moveCall,
	PAYMENT_COIN,
	requestUrl,
	SUI_FREN_TYPE,
	SUI_TYPE,
	Transaction,
	WALLET,
} from "@test/packages/faucet/fixtures.js";
import { pageSequence } from "@test/support/pagination.js";

function eventsOverJsonRpc(rawEvents: unknown[]) {
	const queryEvents = jest
		.fn<(inputs: { query: unknown }) => Promise<unknown>>()
		.mockResolvedValue({ data: rawEvents, nextCursor: null });
	const events = new EventsApiHelpers({
		requireJsonRpcClient: () => ({ queryEvents }),
	} as never);
	return { events, queryEvents };
}

const FAUCET_EVENTS_QUERY = {
	MoveEventModule: { package: "0x31", module: "events" },
};

describe("FaucetApi and Faucet", () => {
	it("constructs event types, casts events, and derives supported coins from add events", async () => {
		const { events, queryEvents } = eventsOverJsonRpc([
			makeEvent(
				{ default_mint_amount: "123" },
				"0x31::events::AddedCoin<0x2::sui::SUI>"
			),
		]);
		const faucetApi = new FaucetApi(fakeApi({ Events: () => events }));
		expect(faucetApi.eventTypes).toEqual({
			mintCoin: "0x31::events::MintedCoin",
			addCoin: "0x31::events::AddedCoin",
		});
		expect(await faucetApi.fetchSupportedCoins()).toEqual([FULL_SUI]);
		expect(queryEvents).toHaveBeenCalledWith(
			expect.objectContaining({ query: FAUCET_EVENTS_QUERY })
		);
		expect(() => new FaucetApi(fakeApi({ addresses: {} }))).toThrow(
			"not all required addresses have been set in provider"
		);

		const mint = FaucetApiCasting.faucetMintCoinEventFromOnChain(
			makeEvent(
				{ amount: "9007199254740993", user: WALLET },
				"0x31::events::MintedCoin<0x2::sui::SUI>"
			) as never
		);
		expect(mint).toEqual({
			coinType: FULL_SUI,
			minter: FULL_ONE,
			amount: 9007199254740993n,
			timestamp: 1_700_000_000_123,
			txnDigest: "digest-event",
			type: "0x31::events::MintedCoin<0x2::sui::SUI>",
		});
		expect(
			FaucetApiCasting.faucetAddCoinEventFromOnChain(
				makeEvent(
					{ default_mint_amount: "123" },
					"0x31::events::AddedCoin<0x2::sui::SUI>"
				) as never
			)
		).toEqual({
			coinType: FULL_SUI,
			timestamp: 1_700_000_000_123,
			txnDigest: "digest-event",
			type: "0x31::events::AddedCoin<0x2::sui::SUI>",
		});
	});

	it("keeps only the generic faucet events of each kind from the events module", async () => {
		const mintedSui = makeEvent(
			{ amount: "5", user: WALLET },
			"0x31::events::MintedCoin<0x2::sui::SUI>"
		);
		const addedSui = makeEvent(
			{ default_mint_amount: "123" },
			"0x31::events::AddedCoin<0x2::sui::SUI>"
		);
		const unrelated = makeEvent({}, "0x31::events::Paused");
		const { events, queryEvents } = eventsOverJsonRpc([
			mintedSui,
			addedSui,
			unrelated,
		]);
		const faucetApi = new FaucetApi(fakeApi({ Events: () => events }));

		const minted = await faucetApi.fetchMintCoinEvents({ limit: 3 });
		const added = await faucetApi.fetchAddCoinEvents({ limit: 3 });

		expect(minted.events.map((event) => event.type)).toEqual([
			"0x31::events::MintedCoin<0x2::sui::SUI>",
		]);
		expect(minted.events[0]?.coinType).toBe(FULL_SUI);
		expect(added.events.map((event) => event.type)).toEqual([
			"0x31::events::AddedCoin<0x2::sui::SUI>",
		]);
		expect(queryEvents.mock.calls.map(([inputs]) => inputs.query)).toEqual([
			FAUCET_EVENTS_QUERY,
			FAUCET_EVENTS_QUERY,
		]);
	});

	it("skips faucet event pages without a match and collects every supported coin", async () => {
		const cursor = { txDigest: "digest-page-2", eventSeq: "0" };
		const pages = () => [
			{
				data: [makeEvent({}, "0x31::events::Paused")],
				nextCursor: cursor,
				hasNextPage: true,
			},
			{
				data: [
					makeEvent(
						{ default_mint_amount: "123" },
						"0x31::events::AddedCoin<0x2::sui::SUI>"
					),
				],
				nextCursor: { ...cursor, eventSeq: "1" },
				hasNextPage: true,
			},
			{
				data: [
					makeEvent(
						{ default_mint_amount: "7" },
						"0x31::events::AddedCoin<0x5::usdc::USDC>"
					),
				],
				nextCursor: { ...cursor, eventSeq: "2" },
				hasNextPage: false,
			},
		];
		const queryEvents =
			jest.fn<(inputs: { cursor?: unknown }) => Promise<unknown>>();
		for (const page of pages()) {
			queryEvents.mockResolvedValueOnce(page);
		}
		const events = new EventsApiHelpers({
			requireJsonRpcClient: () => ({ queryEvents }),
		} as never);
		const faucetApi = new FaucetApi(fakeApi({ Events: () => events }));

		const firstPage = await faucetApi.fetchAddCoinEvents({});
		expect(firstPage.events.map((event) => event.type)).toEqual([
			"0x31::events::AddedCoin<0x2::sui::SUI>",
		]);
		expect(queryEvents.mock.calls[1]?.[0].cursor).toEqual(cursor);

		queryEvents.mockReset();
		for (const page of pages()) {
			queryEvents.mockResolvedValueOnce(page);
		}
		expect(await faucetApi.fetchSupportedCoins()).toEqual([
			FULL_SUI,
			"0x0000000000000000000000000000000000000000000000000000000000000005::usdc::USDC",
		]);
		expect(queryEvents).toHaveBeenCalledTimes(3);
	});

	it("stops the faucet event skip loop when a page repeats its cursor", async () => {
		const cursor = { txDigest: "digest-stuck", eventSeq: "0" };
		const stuckPage = () => ({
			data: [makeEvent({}, "0x31::events::Paused")],
			nextCursor: cursor,
			hasNextPage: true,
		});
		const queryEvents = pageSequence([stuckPage(), stuckPage()]);
		const events = new EventsApiHelpers({
			requireJsonRpcClient: () => ({ queryEvents }),
		} as never);
		const faucetApi = new FaucetApi(fakeApi({ Events: () => events }));

		await expect(faucetApi.fetchAddCoinEvents({})).resolves.toEqual({
			events: [],
			nextCursor: null,
		});
		expect(queryEvents).toHaveBeenCalledTimes(2);
	});

	it("accepts omitted options and a null cursor from JavaScript callers", async () => {
		const pages = () => [
			{
				data: [makeEvent({}, "0x31::events::Paused")],
				nextCursor: { txDigest: "digest-page-2", eventSeq: "0" },
				hasNextPage: true,
			},
			{
				data: [
					makeEvent(
						{ amount: "5", user: WALLET },
						"0x31::events::MintedCoin<0x2::sui::SUI>"
					),
					makeEvent(
						{ default_mint_amount: "123" },
						"0x31::events::AddedCoin<0x2::sui::SUI>"
					),
				],
				nextCursor: null,
				hasNextPage: false,
			},
		];
		let queryEvents = pageSequence(pages());
		const events = new EventsApiHelpers({
			requireJsonRpcClient: () => ({
				queryEvents: (...inputs: unknown[]) => queryEvents(...inputs),
			}),
		} as never);
		const faucetApi = new FaucetApi(fakeApi({ Events: () => events }));
		const callWithoutOptions = faucetApi.fetchMintCoinEvents as (
			inputs?: unknown
		) => ReturnType<typeof faucetApi.fetchMintCoinEvents>;

		const minted = await callWithoutOptions();
		expect(minted.events.map((event) => event.amount)).toEqual([5n]);
		expect(
			queryEvents.mock.calls.map(
				([inputs]) => (inputs as { cursor?: unknown }).cursor
			)
		).toEqual([undefined, { txDigest: "digest-page-2", eventSeq: "0" }]);

		queryEvents = pageSequence(pages());
		const added = await faucetApi.fetchAddCoinEvents({
			cursor: null as never,
		});
		expect(added.events.map((event) => event.coinType)).toEqual([FULL_SUI]);
		expect(added.nextCursor).toBeNull();
	});

	it("builds request and SuiFren mint Move transactions with exact addresses", async () => {
		const coinApi = {
			fetchCoinWithAmountTx: jest.fn(async ({ tx }: { tx: Transaction }) =>
				tx.object(PAYMENT_COIN)
			),
		};
		const faucetApi = new FaucetApi(fakeApi({ Coin: () => coinApi }));
		const request = faucetApi.buildRequestCoinTx({
			coinType: SUI_TYPE,
			walletAddress: WALLET,
		});
		expect(request.getData().sender).toBe(FULL_ONE);
		expect(moveCall(request)).toEqual(
			expect.objectContaining({
				package: `0x${"31".padStart(64, "0")}`,
				module: "faucet",
				function: "mint",
				typeArguments: [SUI_TYPE],
			})
		);
		expect(commands(request).map((command) => command.$kind)).toEqual([
			"MoveCall",
			"TransferObjects",
		]);

		const mint = await faucetApi.fetchBuildMintSuiFrenTx({
			mintFee: 8000000000n,
			suiFrenType: SUI_FREN_TYPE,
			walletAddress: WALLET,
		});
		expect(coinApi.fetchCoinWithAmountTx).toHaveBeenCalledWith(
			expect.objectContaining({
				walletAddress: WALLET,
				coinType: FULL_SUI,
				coinAmount: 8000000000n,
				tx: expect.any(Transaction),
			})
		);
		expect(moveCall(mint)).toEqual(
			expect.objectContaining({
				package: `0x${"32".padStart(64, "0")}`,
				module: "genesis_wrapper",
				function: "mint_and_keep",
				typeArguments: [SUI_FREN_TYPE],
			})
		);
	});

	it("routes Faucet facade calls and event pagination, and reports missing providers", async () => {
		const faucetApi = {
			buildRequestCoinTx: jest.fn().mockReturnValue("request-tx"),
			fetchBuildMintSuiFrenTx: asyncMock<string>().mockResolvedValue("mint-tx"),
		};
		const api = fakeApi({ Faucet: () => faucetApi });
		const faucet = new Faucet({ baseUrl: API_BASE_URL }, api);
		const calls = installJsonFetch([SUI_TYPE]);
		expect(await faucet.getSupportedCoins()).toEqual([SUI_TYPE]);
		expect(requestUrl(calls[0])).toBe(
			`${API_BASE_URL.slice(0, -1)}/api/faucet/supported-coins`
		);
		expect(
			faucet.getRequestCoinTransaction({
				coinType: SUI_TYPE,
				walletAddress: WALLET,
			})
		).toBe("request-tx");
		await expect(
			faucet.getMintSuiFrenTransaction({
				mintFee: 1n,
				suiFrenType: SUI_FREN_TYPE,
				walletAddress: WALLET,
			})
		).resolves.toBe("mint-tx");
		expect(() =>
			new Faucet().getMintSuiFrenTransaction({
				mintFee: 1n,
				suiFrenType: SUI_FREN_TYPE,
				walletAddress: WALLET,
			})
		).toThrow("missing AftermathApi instance");
		expect(() =>
			new Faucet().getRequestCoinTransaction({
				coinType: SUI_TYPE,
				walletAddress: WALLET,
			})
		).toThrow("missing AftermathApi instance");
	});
});
