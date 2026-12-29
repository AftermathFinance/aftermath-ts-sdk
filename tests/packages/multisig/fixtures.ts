import {
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	jest,
} from "@jest/globals";

import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { MLDSA65Keypair } from "@mysten/sui/keypairs/mldsa65";
import { Secp256k1Keypair } from "@mysten/sui/keypairs/secp256k1";
import { Secp256r1Keypair } from "@mysten/sui/keypairs/secp256r1";
import {
	getZkLoginSignature,
	toZkLoginPublicIdentifier,
} from "@mysten/sui/zklogin";

import type { AftermathApi } from "@sdk/general/providers";

import { MultisigApi } from "@sdk/packages/multisig/api/multisigApi";

import { Multisig } from "@sdk/packages/multisig/multisig";

type DcaApiClass = typeof import("@sdk/packages/dca/api/dcaApi").DcaApi;

type ReferralVaultApiClass =
	typeof import("@sdk/packages/referralVault/api/referralVaultApi").ReferralVaultApi;

let DcaApi: DcaApiClass;

let ReferralVaultApi: ReferralVaultApiClass;

beforeAll(async () => {
	jest.unstable_mockModule("@sdk/general/utils/casting", () => ({
		Casting: {
			bigIntFromBytes: (bytes: number[] | Uint8Array) => {
				let value = 0n;
				for (const [index, byte] of bytes.entries()) {
					value += BigInt(byte) * 2n ** BigInt(index * 8);
				}
				return value;
			},
		},
	}));
	({ DcaApi } = await import("@sdk/packages/dca/api/dcaApi"));
	({ ReferralVaultApi } = await import(
		"@sdk/packages/referralVault/api/referralVaultApi"
	));
});

const RECIPIENT = `0x${"2".repeat(64)}`;

const originalFetch = globalThis.fetch;

afterEach(() => {
	globalThis.fetch = originalFetch;
	jest.restoreAllMocks();
});

function fakeApi(
	input: { addresses?: Record<string, unknown>; [key: string]: unknown } = {}
): AftermathApi {
	return {
		client: {},
		addresses: {},
		...input,
	} as unknown as AftermathApi;
}

const SHARED_CUSTODY_PUBLIC_KEY =
	"AP0XJDhaoMdbZPt4zWAvodmR/ev3axPFjtcC6sg16fYY";

const USER_PUBLIC_KEY = Uint8Array.from([
	234, 74, 108, 99, 226, 156, 82, 10, 190, 245, 80, 123, 19, 46, 197, 249, 149,
	71, 118, 174, 190, 190, 123, 146, 66, 30, 234, 105, 20, 70, 210, 44,
]);

const EXPECTED_MULTISIG_ADDRESS =
	"0xc59d4d9d6424ba44eadeb88120e2ef0fa163d1464df643c0e485a2afee37bd6c";

const EXPECTED_MULTISIG_RAW_BYTES = Uint8Array.from([
	2, 0, 253, 23, 36, 56, 90, 160, 199, 91, 100, 251, 120, 205, 96, 47, 161, 217,
	145, 253, 235, 247, 107, 19, 197, 142, 215, 2, 234, 200, 53, 233, 246, 24, 1,
	0, 234, 74, 108, 99, 226, 156, 82, 10, 190, 245, 80, 123, 19, 46, 197, 249,
	149, 71, 118, 174, 190, 190, 123, 146, 66, 30, 234, 105, 20, 70, 210, 44, 1,
	1, 0,
]);

const USER_SECRET_KEY = new Uint8Array(32).fill(7);

const MLDSA65_USER = MLDSA65Keypair.fromSecretKey(USER_SECRET_KEY);
const SECP256K1_USER = Secp256k1Keypair.fromSecretKey(USER_SECRET_KEY);
const SECP256R1_USER = Secp256r1Keypair.fromSecretKey(USER_SECRET_KEY);

const ZKLOGIN_USER = {
	publicKey: toZkLoginPublicIdentifier(7n, "https://accounts.google.com", {
		legacyAddress: false,
	}),
	signature: getZkLoginSignature({
		inputs: {
			proofPoints: {
				a: ["1", "2", "3"],
				b: [
					["1", "2"],
					["3", "4"],
					["5", "6"],
				],
				c: ["1", "2", "3"],
			},
			issBase64Details: {
				value: "yJpc3MiOiJodHRwczovL2FjY291bnRzLmdvb2dsZS5jb20iLC",
				indexMod4: 1,
			},
			headerBase64: "eyJhbGciOiJSUzI1NiJ9",
			addressSeed: "7",
		},
		maxEpoch: "1",
		userSignature: new Uint8Array(97),
	}),
};

// Addresses from `sui keytool multi-sig-address --threshold 1 --weights 1 1`
// (sui 1.85.3), with the shared-custody key first. The CLI takes no zkLogin
// keys, so that address is the BLAKE2b-256 hash of the same multisig layout.
const SECP256K1_CUSTODY = {
	publicKey: SECP256K1_USER.getPublicKey().toSuiPublicKey(),
	address: "0x9ab975005e19d39bcd84e1dc162c4df2372603529f7fa58f1ed26d875709b32c",
};

const FLAGGED_USER_KEYS = [
	{
		scheme: "Secp256k1",
		userPublicKey: SECP256K1_USER.getPublicKey().toSuiBytes(),
		address:
			"0xe83c26b74b47f28170efe771f1530a1394b194ef3ecbacf1cc367ffb5955ec30",
	},
	{
		scheme: "Secp256r1",
		userPublicKey: SECP256R1_USER.getPublicKey().toSuiBytes(),
		address:
			"0xb551a1d280cb855845425beb5cb8c64e2bcaf539acc5b495eb15e989da25df1e",
	},
	{
		scheme: "zkLogin",
		userPublicKey: ZKLOGIN_USER.publicKey.toSuiBytes(),
		address:
			"0x126befce42629b1a12032bcef19826abba17aa7f19cedb28f48131e4b97fe781",
	},
	{
		scheme: "Passkey",
		userPublicKey: Uint8Array.from([
			6,
			...SECP256R1_USER.getPublicKey().toRawBytes(),
		]),
		address:
			"0x0f2954a1ceb1f073a73daf1b10bb33c428fdaa81ff601f6f2ba1d1a37bc1d2a2",
	},
	{
		scheme: "ML-DSA-65",
		userPublicKey: MLDSA65_USER.getPublicKey().toSuiBytes(),
		address:
			"0xfac40efbe69dc287170b64a79c179a6b29d9483c6ad7590ca1450ff7ea2e93f7",
	},
];

const zkLoginKey = (issuer: string, seedLength = 32) =>
	Uint8Array.from([
		5,
		issuer.length,
		...new TextEncoder().encode(issuer),
		...new Uint8Array(seedLength).fill(7),
	]);

// Keys that the `@mysten/sui` constructors accept, or misread, without an error.
const MISPARSED_USER_KEYS = [
	{
		label: "a Secp256k1 key that is not a compressed point",
		userPublicKey: Uint8Array.from([1, ...new Uint8Array(33)]),
	},
	{
		label: "a Secp256r1 key that is not a compressed point",
		userPublicKey: Uint8Array.from([2, ...new Uint8Array(33)]),
	},
	{
		label: "a passkey that is not a compressed point",
		userPublicKey: Uint8Array.from([6, ...new Uint8Array(33)]),
	},
	{
		label: "a zkLogin key with an unnormalized issuer",
		userPublicKey: zkLoginKey("accounts.google.com"),
	},
	{
		label: "a zkLogin key without an issuer",
		userPublicKey: zkLoginKey(""),
	},
	{
		label: "a zkLogin key with a short address seed",
		userPublicKey: zkLoginKey("https://accounts.google.com", 31),
	},
	{
		label: "a zkLogin key with a long address seed",
		userPublicKey: zkLoginKey("https://accounts.google.com", 33),
	},
];

export {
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
};
