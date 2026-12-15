import {
	coinWithBalance,
	DynamicGas,
	installFetch,
	jest,
	makeApi,
	requestBody,
	type Transaction,
	TransactionClass,
} from "@test/general/fixtures/services.js";

const moveCallTx = (target: string) => {
	const tx = new TransactionClass();
	tx.moveCall({ target, arguments: [tx.pure.u64(1)] });
	return tx;
};

describe("Caller-backed general services", () => {
	it("DynamicGas posts v2 JSON and the coin preference to its service prefix", async () => {
		const calls = installFetch({
			txBytes: "updated-tx",
			sponsoredSignature: "sig",
		});
		const tx = {
			toJSON: jest.fn(() => Promise.resolve("serialized-tx")),
		} as unknown as Transaction;
		const dynamicGas = new DynamicGas({ baseUrl: "https://sdk.test" });

		await expect(
			dynamicGas.getUseDynamicGasForTx({
				tx,
				walletAddress: "0xwallet",
				gasCoinType: "0x2::sui::SUI",
			})
		).resolves.toEqual({ txBytes: "updated-tx", sponsoredSignature: "sig" });

		expect(tx.toJSON).toHaveBeenCalledTimes(1);
		expect(tx.toJSON).toHaveBeenCalledWith({ restrictedMoveCalls: undefined });
		expect(calls[0]?.input).toBe("https://sdk.test/api/dynamic-gas");
		expect(requestBody(calls)).toEqual({
			serializedTx: "serialized-tx",
			walletAddress: "0xwallet",
			gasCoinType: "0x2::sui::SUI",
		});
	});

	it("DynamicGas serializes with the configured client's restricted Move calls", async () => {
		const request = {
			walletAddress: "0xwallet",
			gasCoinType: "0x2::sui::SUI",
		};
		const calls = installFetch({ txBytes: "tx", sponsoredSignature: "sig" });

		await expect(
			new DynamicGas({ baseUrl: "https://sdk.test" }).getUseDynamicGasForTx({
				...request,
				tx: moveCallTx("0x2::address_alias::enable"),
			})
		).rejects.toThrow("restricted Move calls");

		const allowAll = new DynamicGas(
			{ baseUrl: "https://sdk.test" },
			makeApi({ core: { restrictedMoveCalls: [] } })
		);
		await expect(
			allowAll.getUseDynamicGasForTx({
				...request,
				tx: moveCallTx("0x2::address_alias::enable"),
			})
		).resolves.toEqual({ txBytes: "tx", sponsoredSignature: "sig" });
		expect(String(requestBody(calls).serializedTx)).toContain("address_alias");

		const custom = new DynamicGas(
			{ baseUrl: "https://sdk.test" },
			makeApi({ core: { restrictedMoveCalls: ["0x1::foo"] } })
		);
		await expect(
			custom.getUseDynamicGasForTx({
				...request,
				tx: moveCallTx("0x1::foo::bar"),
			})
		).rejects.toThrow("restricted Move calls");
		expect(calls).toHaveLength(1);
	});

	it("DynamicGas rejects unresolved intents and named packages before posting", async () => {
		const calls = installFetch({ txBytes: "tx", sponsoredSignature: "sig" });
		const dynamicGas = new DynamicGas(
			{ baseUrl: "https://sdk.test" },
			makeApi({ core: { restrictedMoveCalls: [] } })
		);
		const request = {
			walletAddress: "0xwallet",
			gasCoinType: "0x2::sui::SUI",
		};
		const coinIntentTx = new TransactionClass();
		coinIntentTx.setSender(`0x${"1".repeat(64)}`);
		coinIntentTx.transferObjects(
			[coinWithBalance({ balance: 1n, useGasCoin: false })],
			`0x${"2".repeat(64)}`
		);
		const namedPackageTx = new TransactionClass();
		namedPackageTx.moveCall({ target: "@mvr/demo::module::function" });

		await expect(
			dynamicGas.getUseDynamicGasForTx({ ...request, tx: coinIntentTx })
		).rejects.toThrow(
			"Client must be provided to build or serialize transactions with CoinWithBalance intents"
		);
		await expect(
			dynamicGas.getUseDynamicGasForTx({ ...request, tx: namedPackageTx })
		).rejects.toThrow("contains MVR names but no client was provided");
		expect(calls).toHaveLength(0);
	});
});
