import {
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
});
