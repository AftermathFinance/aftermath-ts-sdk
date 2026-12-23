import { beforeEach, jest } from "@jest/globals";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { fromBase64 } from "@mysten/sui/utils";
import type { UserDataTermsScope } from "@sdk";
import {
	BASE_URL,
	describe,
	expect,
	installJsonFetch,
	it,
	requestBody,
	UserData,
	WALLET,
} from "@test/packages/userData/fixtures.js";
import { installRecordedFetch } from "@test/support/http.js";

const DAY_MS = 86_400_000;
const NOW_MS = Date.UTC(2026, 11, 23, 20);
const TERMS_TEXT = `sdk.test wants you to sign in with your Sui account:
${WALLET}

By signing, you accept the Aftermath Terms and Conditions. This is not a transaction and costs no gas.

Version: 1
Scope: account
Nonce: 3f6d0c1e-8b1a-4f3e-9d57-0a4f5b1c2d3e
Issued At: 2026-12-23T20:00:00.000Z
Expiration Time: 2026-12-24T20:00:00.000Z`;
const NONCE = "3f6d0c1e-8b1a-4f3e-9d57-0a4f5b1c2d3e";
const TERMS_RESPONSE = {
	message: TERMS_TEXT,
	issuedTimestampMs: NOW_MS,
	expirationTimestampMs: NOW_MS + DAY_MS,
};

describe("UserData API and signing contract", () => {
	beforeEach(() => {
		jest.spyOn(Date, "now").mockReturnValue(NOW_MS);
	});

	it("posts wallet lookup and maps a missing key to undefined", async () => {
		const calls = installJsonFetch(null);
		await expect(
			new UserData({ baseUrl: BASE_URL }).getUserPublicKey({
				walletAddress: WALLET,
			})
		).resolves.toBeUndefined();
		expect(calls[0]?.input).toBe(`${BASE_URL}/api/user-data/public-key`);
		expect(requestBody(calls)).toEqual({ walletAddress: WALLET });
	});

	it("saves a public key with signed bytes and preserves a false response", async () => {
		const calls = installJsonFetch(false);
		const body = {
			walletAddress: WALLET,
			bytes: "dGVybXM=",
			signature: "sig",
		};

		await expect(
			new UserData({ baseUrl: BASE_URL }).createUserPublicKey(body)
		).resolves.toBe(false);
		expect(calls[0]?.input).toBe(`${BASE_URL}/api/user-data/save-public-key`);
		expect(requestBody(calls)).toEqual(body);
	});

	it("fetches a terms message for an account and its scopes", async () => {
		const calls = installJsonFetch(TERMS_RESPONSE);
		const { signal } = new AbortController();

		await expect(
			new UserData({ baseUrl: BASE_URL }).getTermsMessage(
				{ walletAddress: WALLET, scopes: ["account", "gas-pool"] },
				signal
			)
		).resolves.toEqual(TERMS_RESPONSE);
		expect(calls[0]?.input).toBe(`${BASE_URL}/api/user-data/terms-message`);
		expect(calls[0]?.init?.method).toBe("POST");
		expect(calls[0]?.init?.signal).toBe(signal);
		expect(requestBody(calls)).toEqual({
			walletAddress: WALLET,
			scopes: ["account", "gas-pool"],
		});
	});

	it("signs the fetched terms message for an account whose key is an alias", async () => {
		const calls = installJsonFetch(TERMS_RESPONSE);
		const aliasKey = Ed25519Keypair.generate();
		const { signal } = new AbortController();

		const { expiresAtMs, ...auth } = await new UserData({
			baseUrl: BASE_URL,
		}).signTermsMessage(
			{
				walletAddress: WALLET,
				scopes: ["account"],
				signMessageCallback: ({ message }) =>
					aliasKey.signPersonalMessage(message),
			},
			signal
		);

		expect(calls).toHaveLength(1);
		expect(calls[0]?.init?.signal).toBe(signal);
		expect(requestBody(calls)).toEqual({
			walletAddress: WALLET,
			scopes: ["account"],
		});
		expect(auth).toEqual({
			walletAddress: WALLET,
			bytes: Buffer.from(TERMS_TEXT, "utf8").toString("base64"),
			signature: expect.any(String),
		});
		expect(expiresAtMs).toBe(NOW_MS + DAY_MS);
		await expect(
			aliasKey
				.getPublicKey()
				.verifyPersonalMessage(fromBase64(auth.bytes), auth.signature)
		).resolves.toBe(true);
	});

	it("counts a gas-pool lifetime from the request on this device's clock", async () => {
		let deviceNowMs = NOW_MS - 3 * DAY_MS;
		const requestedAtMs = deviceNowMs;
		jest.spyOn(Date, "now").mockImplementation(() => deviceNowMs);
		const calls = installRecordedFetch(() => {
			deviceNowMs += 60_000;
			return Response.json({
				...TERMS_RESPONSE,
				message: TERMS_TEXT.replace("account\n", "gas-pool\n").replace(
					"2026-12-24",
					"2027-01-22"
				),
				expirationTimestampMs: NOW_MS + 30 * DAY_MS,
			});
		});

		const { expiresAtMs } = await new UserData({
			baseUrl: BASE_URL,
		}).signTermsMessage({
			walletAddress: WALLET,
			scopes: ["gas-pool"],
			signMessageCallback: () => {
				deviceNowMs += 60_000;
				return Promise.resolve({ signature: "sig" });
			},
		});

		expect(requestBody(calls)).toEqual({
			walletAddress: WALLET,
			scopes: ["gas-pool"],
		});
		expect(expiresAtMs).toBe(requestedAtMs + 30 * DAY_MS);
	});

	it.each([
		["mainnet", { network: "MAINNET" as const }, "aftermath.finance"],
		["a port", { baseUrl: "http://localhost:8080/" }, "localhost:8080"],
		["a default port", { baseUrl: "https://SDK.test:443" }, "sdk.test"],
	])("expects the terms message to name the API host with %s", async (_, config, host) => {
		installJsonFetch({
			...TERMS_RESPONSE,
			message: TERMS_TEXT.replace("sdk.test", host),
		});

		await expect(
			new UserData(config).signTermsMessage({
				walletAddress: WALLET,
				scopes: ["account"],
				signMessageCallback: () => Promise.resolve({ signature: "sig" }),
			})
		).resolves.toMatchObject({ signature: "sig" });
	});

	it("does not ask for a signature when the base URL is relative", async () => {
		installJsonFetch(TERMS_RESPONSE);
		const signMessageCallback = jest.fn(() =>
			Promise.resolve({ signature: "sig" })
		);

		await expect(
			new UserData({ baseUrl: "" }).signTermsMessage({
				walletAddress: WALLET,
				scopes: ["account"],
				signMessageCallback,
			})
		).rejects.toThrow("Invalid URL");
		expect(signMessageCallback).not.toHaveBeenCalled();
	});

	it.each([
		8, 64,
	])("accepts a terms message whose nonce has %i characters", async (length) => {
		installJsonFetch({
			...TERMS_RESPONSE,
			message: TERMS_TEXT.replace(NONCE, "a".repeat(length)),
		});

		await expect(
			new UserData({ baseUrl: BASE_URL }).signTermsMessage({
				walletAddress: WALLET,
				scopes: ["account"],
				signMessageCallback: () => Promise.resolve({ signature: "sig" }),
			})
		).resolves.toMatchObject({ signature: "sig" });
	});

	it("accepts the server's spelling of the account and the scopes", async () => {
		installJsonFetch({
			...TERMS_RESPONSE,
			message: TERMS_TEXT.replace(WALLET, `0x${"0".repeat(62)}a1`).replace(
				"Scope: account",
				"Scope: account gas-pool"
			),
		});

		await expect(
			new UserData({ baseUrl: BASE_URL }).signTermsMessage({
				walletAddress: "0xa1",
				scopes: ["gas-pool", "account", "gas-pool"],
				signMessageCallback: () => Promise.resolve({ signature: "sig" }),
			})
		).resolves.toMatchObject({ walletAddress: "0xa1", signature: "sig" });
	});

	it("checks the scopes that it requested if the caller's array changes meanwhile", async () => {
		const scopes: UserDataTermsScope[] = ["account"];
		installRecordedFetch(() => {
			scopes.push("gas-pool");
			return Response.json(TERMS_RESPONSE);
		});

		await expect(
			new UserData({ baseUrl: BASE_URL }).signTermsMessage({
				walletAddress: WALLET,
				scopes,
				signMessageCallback: () => Promise.resolve({ signature: "sig" }),
			})
		).resolves.toMatchObject({ signature: "sig" });
	});

	const expectRefusal = async (
		response: unknown,
		scopes: UserDataTermsScope[],
		reason: string
	) => {
		installJsonFetch(response);
		const signMessageCallback = jest.fn(() =>
			Promise.resolve({ signature: "sig" })
		);
		await expect(
			new UserData({ baseUrl: BASE_URL }).signTermsMessage({
				walletAddress: WALLET,
				scopes,
				signMessageCallback,
			})
		).rejects.toThrow(
			new Error(`refusing to sign the terms message: ${reason}`)
		);
		expect(signMessageCallback).not.toHaveBeenCalled();
	};

	const HEADER_REASON =
		'line 1 is not "sdk.test wants you to sign in with your Sui account:"';
	const STATEMENT_REASON =
		'line 4 is not "By signing, you accept the Aftermath Terms and Conditions. This is not a transaction and costs no gas."';
	const ISSUED_REASON = 'line 9 is not "Issued At: 2026-12-23T20:00:00.000Z"';
	const EXPIRES_REASON =
		'line 10 is not "Expiration Time: 2026-12-24T20:00:00.000Z"';
	const NONCE_REASON = "its nonce is not 8 to 64 letters, digits or hyphens";
	const LAST_TIME = "2026-12-24T20:00:00.000Z";

	it.each([
		["nothing", TERMS_TEXT, "", HEADER_REASON],
		[
			"the legacy constant",
			TERMS_TEXT,
			"Aftermath Terms and Conditions",
			HEADER_REASON,
		],
		["another host", "sdk.test", "aftermath.finance", HEADER_REASON],
		["a longer host", "sdk.test", "sdk.test.evil.com", HEADER_REASON],
		["another port", "sdk.test", "sdk.test:8443", HEADER_REASON],
		["another header", "sign in with", "log in with", HEADER_REASON],
		["text before it", "sdk.test", "\nsdk.test", HEADER_REASON],
		[
			"another account",
			WALLET,
			`0x${"2".repeat(64)}`,
			`line 2 is not "${WALLET}"`,
		],
		[
			"a line after the account",
			`${WALLET}\n`,
			`${WALLET}\nURI: x`,
			'line 3 is not ""',
		],
		["another statement", "costs no gas", "is free", STATEMENT_REASON],
		[
			"another version",
			"Version: 1",
			"Version: 2",
			'line 6 is not "Version: 1"',
		],
		[
			"a scope that was not asked for",
			"Scope: account",
			"Scope: account gas-pool",
			'line 7 is not "Scope: account"',
		],
		[
			"another scope",
			"Scope: account",
			"Scope: gas-pool",
			'line 7 is not "Scope: account"',
		],
		[
			"another nonce label",
			"Nonce: ",
			"Token: ",
			`line 8 is not "Nonce: ${NONCE}"`,
		],
		["a short nonce", NONCE, "3f6d0c1", NONCE_REASON],
		["a long nonce", NONCE, "a".repeat(65), NONCE_REASON],
		["a nonce with a space", "3f6d0c1e-", "3f6d0c1e ", NONCE_REASON],
		[
			"another issue time",
			"Issued At: 2026-12-23",
			"Issued At: 2026-12-22",
			ISSUED_REASON,
		],
		[
			"another issue time format",
			"23T20:00:00.000Z",
			"23T20:00:00Z",
			ISSUED_REASON,
		],
		["another expiration time", "2026-12-24", "2027-12-24", EXPIRES_REASON],
		["other line endings", "account:\n", "account:\r\n", HEADER_REASON],
		["a trailing newline", LAST_TIME, `${LAST_TIME}\n`, "it has extra lines"],
		["text after it", LAST_TIME, `${LAST_TIME}\nURI: x`, "it has extra lines"],
	])("does not ask for a signature when the terms message has %s", async (_, from, to, reason) => {
		await expectRefusal(
			{ ...TERMS_RESPONSE, message: TERMS_TEXT.replace(from, to) },
			["account"],
			reason
		);
	});

	it("does not ask for a signature when the terms message lacks a scope", async () => {
		await expectRefusal(
			TERMS_RESPONSE,
			["account", "gas-pool"],
			'line 7 is not "Scope: account gas-pool"'
		);
	});

	it.each([
		null,
		{},
	])("does not ask for a signature when the terms message is %j", async (message) => {
		await expectRefusal(
			{ ...TERMS_RESPONSE, message },
			["account"],
			"the API returned no text"
		);
	});

	const DAY_REASON = "it must expire within 1 day(s) of its issue time";

	it.each<[string, UserDataTermsScope[], number, string]>([
		["no lifetime", ["account"], 0, DAY_REASON],
		["a negative lifetime", ["account"], -1, DAY_REASON],
		["more than a day for account", ["account"], DAY_MS + 1, DAY_REASON],
		[
			"more than a day for both scopes",
			["account", "gas-pool"],
			DAY_MS + 1,
			DAY_REASON,
		],
		[
			"more than 30 days for gas-pool",
			["gas-pool"],
			30 * DAY_MS + 1,
			"it must expire within 30 day(s) of its issue time",
		],
	])("does not ask for a signature when the terms message has %s", async (_, scopes, lifetimeMs, reason) => {
		const expirationTimestampMs = NOW_MS + lifetimeMs;
		await expectRefusal(
			{
				...TERMS_RESPONSE,
				message: TERMS_TEXT.replace(
					"Scope: account",
					`Scope: ${scopes.join(" ")}`
				).replace(
					"2026-12-24T20:00:00.000Z",
					new Date(expirationTimestampMs).toISOString()
				),
				expirationTimestampMs,
			},
			scopes,
			reason
		);
	});

	const TIMES_REASON = "its times are not Unix times in whole milliseconds";
	const datedTerms = (issued: unknown, expires: unknown) => ({
		message: TERMS_TEXT.replace(
			"2026-12-23T20:00:00.000Z",
			new Date(issued as number).toISOString()
		).replace(LAST_TIME, new Date(expires as number).toISOString()),
		issuedTimestampMs: issued,
		expirationTimestampMs: expires,
	});

	it.each([
		["years as text", "2026", "9999"],
		["an issue time as text", "2026", NOW_MS],
		["an expiration time as text", NOW_MS, "9999"],
		["a fraction in the issue time", NOW_MS + 0.5, NOW_MS + 1],
		["a fraction in the expiration time", NOW_MS, NOW_MS + 1.5],
		["a negative issue time", -62_167_219_200_001, -62_167_219_200_000],
	])("does not ask for a signature when the terms times have %s", async (_, issued, expires) => {
		await expectRefusal(datedTerms(issued, expires), ["account"], TIMES_REASON);
	});

	it.each([
		["issuedTimestampMs", null],
		["issuedTimestampMs", 2 ** 53],
		["expirationTimestampMs", null],
		["expirationTimestampMs", 2 ** 53],
	])("does not ask for a signature when %s in the terms response is %j", async (field, value) => {
		await expectRefusal(
			{ ...TERMS_RESPONSE, [field]: value },
			["account"],
			TIMES_REASON
		);
	});

	const EXPIRES_AHEAD = "it expires too far ahead of this device's clock";
	const ISSUED_AHEAD = "it was issued too far ahead of this device's clock";

	it.each<[string, UserDataTermsScope[], number, number, string]>([
		[
			"issued just past the clock allowance",
			["account"],
			3 * DAY_MS + 1,
			1,
			ISSUED_AHEAD,
		],
		["issued next year", ["account"], 365 * DAY_MS, DAY_MS, EXPIRES_AHEAD],
		["expiring in 100 years", ["gas-pool"], 0, 36_525 * DAY_MS, EXPIRES_AHEAD],
		[
			"expiring just past the account allowance",
			["account"],
			0,
			4 * DAY_MS + 1,
			EXPIRES_AHEAD,
		],
		[
			"expiring just past the gas-pool allowance",
			["gas-pool"],
			0,
			33 * DAY_MS + 1,
			EXPIRES_AHEAD,
		],
	])("does not ask for a signature when the terms message is %s", async (_, scopes, issuedInMs, lifetimeMs, reason) => {
		const issued = NOW_MS + issuedInMs;
		const response = datedTerms(issued, issued + lifetimeMs);
		await expectRefusal(
			{
				...response,
				message: response.message.replace(
					"Scope: account",
					`Scope: ${scopes.join(" ")}`
				),
			},
			scopes,
			reason
		);
	});

	it("does not ask for a signature when the terms request is refused", async () => {
		installJsonFetch({ message: "no such route" }, 404);
		const signMessageCallback = jest.fn(() =>
			Promise.resolve({ signature: "sig" })
		);

		await expect(
			new UserData({ baseUrl: BASE_URL }).signTermsMessage({
				walletAddress: WALLET,
				scopes: ["account"],
				signMessageCallback,
			})
		).rejects.toMatchObject({ kind: "http", status: 404 });
		expect(signMessageCallback).not.toHaveBeenCalled();
	});

	it("passes on the error of a wallet that declines to sign", async () => {
		installJsonFetch(TERMS_RESPONSE);
		const declined = new Error("declined");

		await expect(
			new UserData({ baseUrl: BASE_URL }).signTermsMessage({
				walletAddress: WALLET,
				scopes: ["account"],
				signMessageCallback: () => Promise.reject(declined),
			})
		).rejects.toBe(declined);
	});

	it("keeps the deprecated terms constant and legacy account messages", () => {
		const client = new UserData();
		expect(UserData.termsAndConditionsMessage).toBe(
			"Aftermath Terms and Conditions"
		);
		expect(client.createTermsAndConditionsMessage()).toBe(
			"Aftermath Terms and Conditions"
		);
		expect(client.createUserAccountMessageToSign()).toEqual({
			action: "CREATE_USER_ACCOUNT",
		});
		expect(client.createSignTermsAndConditionsMessageToSign()).toEqual({
			action: "SIGN_TERMS_AND_CONDITIONS",
		});
	});
});
