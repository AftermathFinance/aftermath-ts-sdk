import {
	describe,
	Ed25519Keypair,
	EXPECTED_MULTISIG_ADDRESS,
	EXPECTED_MULTISIG_RAW_BYTES,
	expect,
	FLAGGED_USER_KEYS,
	fakeApi,
	it,
	jest,
	MISPARSED_USER_KEYS,
	MLDSA65_USER,
	Multisig,
	MultisigApi,
	RECIPIENT,
	SECP256K1_CUSTODY,
	SECP256K1_USER,
	SHARED_CUSTODY_PUBLIC_KEY,
	USER_PUBLIC_KEY,
	ZKLOGIN_USER,
} from "@test/packages/multisig/fixtures.js";

const configuredApi = (
	publicKey = SHARED_CUSTODY_PUBLIC_KEY,
	client: Record<string, unknown> = {}
) =>
	new MultisigApi(
		fakeApi({
			client,
			addresses: { sharedCustody: { address: RECIPIENT, publicKey } },
		})
	);

describe("Multisig API and facade", () => {
	it("requires shared-custody addresses", () => {
		expect(() => new MultisigApi(fakeApi())).toThrow(
			"not all required addresses have been set in provider"
		);
	});

	it("derives a deterministic 1-of-2 multisig from 32-byte and flagged keys", () => {
		const api = new MultisigApi(
			fakeApi({
				addresses: {
					sharedCustody: {
						address: RECIPIENT,
						publicKey: SHARED_CUSTODY_PUBLIC_KEY,
					},
				},
			})
		);

		const result = api.getMultisigForUser({ userPublicKey: USER_PUBLIC_KEY });
		const flaggedUserKey = Uint8Array.from([0, ...USER_PUBLIC_KEY]);
		const flaggedResult = api.getMultisigForUser({
			userPublicKey: flaggedUserKey,
		});

		expect(result.address).toBe(EXPECTED_MULTISIG_ADDRESS);
		expect(result.publicKey.toRawBytes()).toEqual(EXPECTED_MULTISIG_RAW_BYTES);
		expect(flaggedResult.address).toBe(EXPECTED_MULTISIG_ADDRESS);
		expect(flaggedResult.publicKey.toRawBytes()).toEqual(
			EXPECTED_MULTISIG_RAW_BYTES
		);
	});

	it.each(
		FLAGGED_USER_KEYS
	)("derives the custody address for a $scheme user key", ({
		userPublicKey,
		address,
	}) => {
		const result = configuredApi().getMultisigForUser({ userPublicKey });
		const [, userMember] = result.publicKey.getPublicKeys();

		expect(result.address).toBe(address);
		expect(userMember?.publicKey.toSuiBytes()).toEqual(userPublicKey);
		expect(userMember?.weight).toBe(1);
	});

	it("parses the shared-custody key by its scheme flag", () => {
		const result = configuredApi(
			SECP256K1_CUSTODY.publicKey
		).getMultisigForUser({ userPublicKey: USER_PUBLIC_KEY });
		const [custodyMember] = result.publicKey.getPublicKeys();

		expect(result.address).toBe(SECP256K1_CUSTODY.address);
		expect(custodyMember?.publicKey.toSuiPublicKey()).toBe(
			SECP256K1_CUSTODY.publicKey
		);
	});

	it("rejects a shared-custody key with an unknown scheme flag", () => {
		const publicKey = Buffer.from(new Uint8Array(33).fill(255)).toString(
			"base64"
		);
		expect(() =>
			configuredApi(publicKey).getMultisigForUser({
				userPublicKey: USER_PUBLIC_KEY,
			})
		).toThrow("unsupported scheme flag `255`");
	});

	it.each(MISPARSED_USER_KEYS)("rejects $label", ({ userPublicKey }) => {
		expect(() => configuredApi().getMultisigForUser({ userPublicKey })).toThrow(
			"malformed"
		);
	});

	it("lets an ML-DSA-65 user key sign for the custody multisig", async () => {
		const { publicKey } = configuredApi().getMultisigForUser({
			userPublicKey: MLDSA65_USER.getPublicKey().toSuiBytes(),
		});
		const message = new TextEncoder().encode("custody");
		const { signature } = await MLDSA65_USER.signPersonalMessage(message);
		const combined = publicKey.combinePartialSignatures([signature]);

		await expect(
			publicKey.verifyPersonalMessage(message, combined)
		).resolves.toBe(true);
	});

	it("verifies a zkLogin user's signature with the configured client", async () => {
		const verifySignature = jest
			.fn<(input: { address: string }) => Promise<{ valid: boolean }>>()
			.mockResolvedValue({ valid: true });
		const { publicKey } = configuredApi(SHARED_CUSTODY_PUBLIC_KEY, {
			core: { verifySignature },
		}).getMultisigForUser({
			userPublicKey: ZKLOGIN_USER.publicKey.toSuiBytes(),
		});
		const combined = publicKey.combinePartialSignatures([
			ZKLOGIN_USER.signature,
		]);

		await expect(
			publicKey.verifyPersonalMessage(new Uint8Array([1]), combined)
		).resolves.toBe(true);
		expect(verifySignature.mock.calls[0]?.[0].address).toBe(
			ZKLOGIN_USER.publicKey.toSuiAddress()
		);
	});

	it.each([
		["an unflagged ML-DSA-65 key", MLDSA65_USER.getPublicKey().toRawBytes()],
		["an unflagged Secp256k1 key", SECP256K1_USER.getPublicKey().toRawBytes()],
		["a truncated ML-DSA-65 key", new Uint8Array(1952).fill(7)],
		[
			"an unflagged ML-DSA-65 key that starts with the zkLogin flag",
			Uint8Array.from([
				5,
				...MLDSA65_USER.getPublicKey().toRawBytes().subarray(1),
			]),
		],
		["a multisig key", Uint8Array.from([3, ...EXPECTED_MULTISIG_RAW_BYTES])],
		["an unknown scheme flag", new Uint8Array(33).fill(255)],
		["an empty key", new Uint8Array()],
	])("rejects %s", (_label, userPublicKey) => {
		expect(() =>
			configuredApi().getMultisigForUser({ userPublicKey })
		).toThrow();
	});

	it("rejects malformed user public keys", () => {
		const api = new MultisigApi(
			fakeApi({
				addresses: {
					sharedCustody: {
						address: RECIPIENT,
						publicKey: SHARED_CUSTODY_PUBLIC_KEY,
					},
				},
			})
		);
		expect(() =>
			api.getMultisigForUser({ userPublicKey: new Uint8Array(31) })
		).toThrow();
	});

	it("rejects a shared-custody record without a public key", () => {
		const api = new MultisigApi(
			fakeApi({
				addresses: {
					sharedCustody: { address: RECIPIENT, publicKey: "" },
				},
			})
		);
		expect(() =>
			api.getMultisigForUser({ userPublicKey: USER_PUBLIC_KEY })
		).toThrow();
	});

	it("delegates through the public facade and reports a missing provider", () => {
		const getMultisigForUser = jest.fn().mockReturnValue({
			address: EXPECTED_MULTISIG_ADDRESS,
			publicKey: "public-key",
		});
		const api = fakeApi({
			Multisig: () => ({ getMultisigForUser }),
		});
		const client = new Multisig({}, api);
		const input = { userPublicKey: USER_PUBLIC_KEY };

		expect(client.getMultisigForUser(input)).toEqual({
			address: EXPECTED_MULTISIG_ADDRESS,
			publicKey: "public-key",
		});
		expect(getMultisigForUser).toHaveBeenCalledWith(input);
		expect(() => new Multisig().getMultisigForUser(input)).toThrow(
			"missing AftermathApi instance"
		);
	});

	it("uses fixed Ed25519 inputs rather than random key material", () => {
		const keypair = Ed25519Keypair.fromSecretKey(new Uint8Array(32).fill(7));
		expect(keypair.getPublicKey().toRawBytes()).toEqual(USER_PUBLIC_KEY);
	});
});
