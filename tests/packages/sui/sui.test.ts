import { installJsonFetch, Sui } from "@test/packages/sui/fixtures.js";

describe("Sui HTTP system state", () => {
	it("fetches system state through the Aftermath API endpoint and parses bigint fields", async () => {
		const calls = installJsonFetch({
			epoch: "42n",
			activeValidators: [],
			protocolVersion: "1n",
		});
		const state = await new Sui({
			baseUrl: "https://sdk.test",
		}).getSystemState();
		expect(state).toEqual({
			epoch: 42n,
			activeValidators: [],
			protocolVersion: 1n,
		});
		expect(calls[0]?.input).toBe("https://sdk.test/api/sui/system-state");
		expect(calls[0]?.init?.method).toBeUndefined();
	});

	it("surfaces an HTTP status error instead of returning a partial state", async () => {
		installJsonFetch({ error: "backend unavailable" }, 503);
		await expect(
			new Sui({ baseUrl: "https://sdk.test" }).getSystemState()
		).rejects.toMatchObject({ kind: "http", status: 503 });
	});
});
