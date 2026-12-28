import {
	API_BASE_URL,
	commands,
	describe,
	expect,
	Faucet,
	FaucetApi,
	FaucetApiCasting,
	FaucetNetworkError,
	FULL_ONE,
	FULL_SUI,
	fakeApi,
	installJsonFetch,
	it,
	jest,
	makeEvent,
	moveCall,
	requestUrl,
	SUI_TYPE,
	WALLET,
} from "@test/packages/faucet/fixtures.js";

describe("FaucetApi and Faucet", () => {
	it("constructs event types and casts events", () => {
		const faucetApi = new FaucetApi(fakeApi());
		expect(faucetApi.eventTypes).toEqual({
			mintCoin: "0x31::events::MintedCoin",
			addCoin: "0x31::events::AddedCoin",
		});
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

	it("builds request Move transactions with exact addresses", () => {
		const faucetApi = new FaucetApi(fakeApi());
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
	});

	it("routes Faucet facade calls and reports missing providers", async () => {
		const faucetApi = {
			buildRequestCoinTx: jest.fn().mockReturnValue("request-tx"),
		};
		const api = fakeApi({ Faucet: () => faucetApi });
		const faucet = new Faucet(
			{ network: "TESTNET", baseUrl: API_BASE_URL },
			api
		);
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
		expect(() =>
			new Faucet({ network: "TESTNET" }).getRequestCoinTransaction({
				coinType: SUI_TYPE,
				walletAddress: WALLET,
			})
		).toThrow("missing AftermathApi instance");
	});

	it("rejects every network except testnet at construction", () => {
		for (const network of ["MAINNET", "DEVNET", "LOCAL"] as const) {
			expect(() => new Faucet({ network })).toThrow(FaucetNetworkError);
		}
		expect(() => new Faucet({ network: "MAINNET" })).toThrow(
			"The Aftermath faucet is only available on testnet"
		);
		expect(new Faucet({ network: "TESTNET" })).toBeInstanceOf(Faucet);
		expect(new Faucet({ network: "TESTNET" }, fakeApi())).toBeInstanceOf(
			Faucet
		);
		expect(() => new Faucet()).toThrow(FaucetNetworkError);
		expect(() => new Faucet({ baseUrl: API_BASE_URL })).toThrow(
			"configured for no network"
		);
		expect(
			() =>
				new Faucet({ network: "TESTNET" }, fakeApi({}, undefined, "mainnet"))
		).toThrow(`the SuiGrpcClient's network is "mainnet"`);
		expect(
			() =>
				new Faucet({ network: "TESTNET" }, fakeApi({}, undefined, "my-testnet"))
		).toThrow(FaucetNetworkError);
		expect(() => new FaucetApi(fakeApi({}, undefined, "localnet"))).toThrow(
			FaucetNetworkError
		);

		const error = (() => {
			try {
				new FaucetApi(fakeApi({}, undefined, "mainnet"));
			} catch (caught) {
				return caught;
			}
			return undefined;
		})();
		expect(error).toBeInstanceOf(FaucetNetworkError);
		expect(error).toMatchObject({
			name: "FaucetNetworkError",
			network: "mainnet",
			source: "client",
		});
	});
});
