import { jest } from "@jest/globals";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { fromBase64 } from "@mysten/sui/utils";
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
const NOW_MS = 1_800_000_000_000;
const TERMS_TEXT = `aftermath.finance wants you to sign in with your Sui account:\n${WALLET}\n\n…`;
const TERMS_RESPONSE = {
	message: TERMS_TEXT,
	issuedTimestampMs: NOW_MS,
	expirationTimestampMs: NOW_MS + DAY_MS,
};

describe("UserData API and signing contract", () => {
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
		jest.spyOn(Date, "now").mockReturnValue(NOW_MS);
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
		const serverNowMs = NOW_MS + 3 * DAY_MS;
		let deviceNowMs = NOW_MS;
		jest.spyOn(Date, "now").mockImplementation(() => deviceNowMs);
		const calls = installRecordedFetch(() => {
			deviceNowMs += 60_000;
			return Response.json({
				...TERMS_RESPONSE,
				issuedTimestampMs: serverNowMs,
				expirationTimestampMs: serverNowMs + 30 * DAY_MS,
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
		expect(expiresAtMs).toBe(NOW_MS + 30 * DAY_MS);
	});

	it.each([
		["an empty message", { message: "" }],
		["a message that is not text", { message: {} }],
		["no message", { message: null }],
		["no expiration time", { expirationTimestampMs: null }],
		["no lifetime", { expirationTimestampMs: NOW_MS }],
	])("does not ask for a signature when the terms response has %s", async (_, change) => {
		installJsonFetch({ ...TERMS_RESPONSE, ...change });
		const signMessageCallback = jest.fn(() =>
			Promise.resolve({ signature: "sig" })
		);

		await expect(
			new UserData({ baseUrl: BASE_URL }).signTermsMessage({
				walletAddress: WALLET,
				scopes: ["account"],
				signMessageCallback,
			})
		).rejects.toThrow(new Error("the terms message response is malformed"));
		expect(signMessageCallback).not.toHaveBeenCalled();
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
