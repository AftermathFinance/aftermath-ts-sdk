import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { SuiGrpcClient } from "@mysten/sui/grpc";
// biome-ignore lint/performance/noNamespaceImport: Inspect the built package's named exports as a consumer.
import * as publishedSdk from "aftermath-ts-sdk";
import {
	Aftermath,
	AftermathApi,
	FaucetNetworkError,
	isAftermathTransportError,
	isFaucetNetworkError,
} from "aftermath-ts-sdk";
import ts from "typescript";

test("built SDK contract works through package imports", async () => {
	const packageJson = JSON.parse(
		await readFile(new URL("../package.json", import.meta.url))
	);
	assert.equal(packageJson.exports["."].default, "./dist/index.js");
	assert.equal(packageJson.exports["."].types, "./dist/index.d.ts");

	const requests = [];
	const originalFetch = globalThis.fetch;
	globalThis.fetch = (input, init) => {
		const url = String(input);
		requests.push({ url, method: init?.method ?? "GET" });
		if (url.endsWith("/addresses")) {
			return Promise.resolve(Response.json({}));
		}
		if (url.endsWith("/router/supported-coins")) {
			return Promise.resolve(Response.json(["0x2::sui::SUI"]));
		}
		if (url.endsWith("/router/supported-coins/error")) {
			return Promise.resolve(
				new Response("unavailable", {
					status: 503,
					headers: { "Retry-After": "2" },
				})
			);
		}
		throw new Error(`Unexpected request: ${url}`);
	};

	try {
		const sdk = await Aftermath.create({
			network: "LOCAL",
			baseUrl: "http://127.0.0.1:3000",
			fullnodeUrl: "http://127.0.0.1:9000",
		});
		for (const accessor of [
			"Auth",
			"Coin",
			"Dca",
			"DynamicGas",
			"Farms",
			"Faucet",
			"GasPools",
			"LimitOrders",
			"Multisig",
			"NftAmm",
			"Perpetuals",
			"Pools",
			"ReferralVault",
			"Referrals",
			"Rewards",
			"Router",
			"Staking",
			"Sui",
			"UserData",
			"Prices",
			"Wallet",
		]) {
			assert.equal(typeof sdk[accessor], "function", `${accessor} accessor`);
		}
		for (const namedExport of [
			"Aftermath",
			"AftermathApi",
			"Auth",
			"Coin",
			"Farms",
			"Faucet",
			"GasPools",
			"NftAmm",
			"Perpetuals",
			"Pools",
			"ReferralVault",
			"Router",
			"Staking",
			"Sui",
			"FaucetNetworkError",
			"isAftermathTransportError",
			"isFaucetNetworkError",
		]) {
			assert.ok(namedExport in publishedSdk, `${namedExport} named export`);
		}
		for (const removedExport of [
			"SuiFrens",
			"JsonRpcClientRequiredError",
			"isJsonRpcClientRequiredError",
		]) {
			assert.ok(
				!(removedExport in publishedSdk),
				`${removedExport} must not be exported`
			);
		}
		assert.throws(
			() => sdk.Faucet(),
			(error) =>
				error instanceof FaucetNetworkError &&
				isFaucetNetworkError(error) &&
				error.network === "LOCAL" &&
				error.source === "config"
		);
		assert.deepEqual(await sdk.Router().getSupportedCoins(), ["0x2::sui::SUI"]);
		await assert.rejects(
			sdk.Router().searchSupportedCoins({ filter: "error" }),
			(error) =>
				isAftermathTransportError(error) &&
				error.kind === "http" &&
				error.status === 503 &&
				error.retryAfterMs === 2000
		);
		assert.deepEqual(requests, [
			{ url: "http://127.0.0.1:3000/api/addresses", method: "GET" },
			{
				url: "http://127.0.0.1:3000/api/router/supported-coins",
				method: "GET",
			},
			{
				url: "http://127.0.0.1:3000/api/router/supported-coins/error",
				method: "GET",
			},
		]);

		const client = new SuiGrpcClient({
			network: "localnet",
			baseUrl: "http://127.0.0.1:9000",
		});
		const api = new AftermathApi(client, {});
		assert.equal(api.client, client);
		assert.equal(typeof api.Objects().fetchObject, "function");
		assert.equal("requireJsonRpcClient" in api, false);

		console.log(
			JSON.stringify({
				ok: true,
				surface: "built ESM entrypoint, provider HTTP, low-level client",
				requests,
			})
		);
	} finally {
		globalThis.fetch = originalFetch;
	}
});

test("JSON-RPC types are exported only under the SuiJsonRpcTypes namespace", () => {
	const declarationFile = fileURLToPath(
		new URL("../dist/index.d.ts", import.meta.url)
	);
	const program = ts.createProgram([declarationFile], {
		noEmit: true,
		skipLibCheck: true,
	});
	const checker = program.getTypeChecker();
	const sourceFile = program.getSourceFile(declarationFile);
	assert.ok(sourceFile, "dist/index.d.ts must load");
	const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
	assert.ok(moduleSymbol, "dist/index.d.ts must be a module");

	const rootExports = checker.getExportsOfModule(moduleSymbol);
	const rootNames = new Set(rootExports.map((symbol) => symbol.getName()));
	const namespaceSymbol = rootExports.find(
		(symbol) => symbol.getName() === "SuiJsonRpcTypes"
	);
	assert.ok(namespaceSymbol, "SuiJsonRpcTypes must be a root export");
	for (const removed of [
		"SuiJsonRpcClientLike",
		"SuiJsonRpcClientMethod",
		"SingleJsonRpcMethod",
		"JsonRpcClientRequiredError",
	]) {
		assert.equal(rootNames.has(removed), false, `${removed} was removed`);
	}

	const resolvedNamespace =
		// biome-ignore lint/suspicious/noBitwiseOperators: TypeScript symbol flags are bitmasks.
		namespaceSymbol.flags & ts.SymbolFlags.Alias
			? checker.getAliasedSymbol(namespaceSymbol)
			: namespaceSymbol;
	const memberNames = checker
		.getExportsOfModule(resolvedNamespace)
		.map((symbol) => symbol.getName());
	assert.ok(memberNames.length > 0, "SuiJsonRpcTypes must have members");
	for (const removed of [
		"QueryEventsParams",
		"QueryTransactionBlocksParams",
		"GetLatestSuiSystemStateParams",
		"SuiEventFilter",
	]) {
		assert.equal(
			memberNames.includes(removed),
			false,
			`SuiJsonRpcTypes.${removed} was trimmed`
		);
	}
	const leaked = memberNames.filter((name) => rootNames.has(name));
	assert.deepEqual(
		leaked,
		[],
		"SuiJsonRpcTypes members must not be root exports"
	);
});
