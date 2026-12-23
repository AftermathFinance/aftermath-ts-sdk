import { SIGNATURE_FLAG_TO_SCHEME } from "@mysten/sui/cryptography";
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
	MLDSA65_USER_KEY,
	Multisig,
	MultisigApi,
	RECIPIENT,
	SECP256K1_USER,
	SHARED_CUSTODY_PUBLIC_KEY,
	USER_PUBLIC_KEY,
} from "@test/packages/multisig/fixtures.js";

const configuredApi = () =>
	new MultisigApi(
		fakeApi({
			addresses: {
				sharedCustody: {
					address: RECIPIENT,
					publicKey: SHARED_CUSTODY_PUBLIC_KEY,
				},
			},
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

	// `@mysten/sui` knows ML-DSA-65 (scheme flag 7) from 2.36.0.
	const itWithMlDsa = 7 in SIGNATURE_FLAG_TO_SCHEME ? it : it.skip;

	itWithMlDsa("derives the custody address for an ML-DSA-65 user key", () => {
		const { userPublicKey, address } = MLDSA65_USER_KEY;
		const result = configuredApi().getMultisigForUser({ userPublicKey });
		const [, userMember] = result.publicKey.getPublicKeys();

		expect(result.address).toBe(address);
		expect(userMember?.publicKey.toSuiBytes()).toEqual(userPublicKey);
	});

	it.each([
		["an unflagged ML-DSA-65 key", MLDSA65_USER_KEY.userPublicKey.subarray(1)],
		["an unflagged Secp256k1 key", SECP256K1_USER.getPublicKey().toRawBytes()],
		["a truncated ML-DSA-65 key", new Uint8Array(1952).fill(7)],
		[
			"an unflagged ML-DSA-65 key that starts with the zkLogin flag",
			Uint8Array.from([5, ...MLDSA65_USER_KEY.userPublicKey.subarray(2)]),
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
