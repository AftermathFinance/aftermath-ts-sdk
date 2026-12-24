import {
	type PublicKey,
	SIGNATURE_FLAG_TO_SCHEME,
	type SignatureFlag,
	type SignatureScheme,
} from "@mysten/sui/cryptography";
import { Ed25519PublicKey } from "@mysten/sui/keypairs/ed25519";
import { MultiSigPublicKey } from "@mysten/sui/multisig";
import { fromBase64, toBase64, toHex } from "@mysten/sui/utils";
import { publicKeyFromSuiBytes } from "@mysten/sui/verify";
import { toZkLoginPublicIdentifier } from "@mysten/sui/zklogin";
import type { AftermathApi } from "../../../general/providers/aftermathApi";
import type { SharedCustodyAddresses } from "../../../types";
import type { ApiMultisigUserBody, MultisigData } from "../multisigTypes";

/**
 * Derives the Aftermath shared-custody multisig key for a user's public key.
 *
 * The derivation is local. This class does not make network requests or sign
 * transactions.
 */
export class MultisigApi {
	// =========================================================================
	//  Class Members
	// =========================================================================

	/** Shared-custody address and base64-encoded, scheme-flagged public key from the provider. */
	readonly sharedCustodyAddresses: SharedCustodyAddresses;

	// =========================================================================
	//  Constructor
	// =========================================================================

	/**
	 * Creates a multisig derivation helper from a configured `AftermathApi`.
	 *
	 * @param api - Provider containing the shared-custody public key.
	 * @throws `Error` when shared-custody addresses are not configured.
	 */
	constructor(private readonly api: AftermathApi) {
		const sharedCustodyAddresses = this.api.addresses.sharedCustody;
		if (!sharedCustodyAddresses) {
			throw new Error("not all required addresses have been set in provider");
		}

		this.sharedCustodyAddresses = sharedCustodyAddresses;
	}

	// =========================================================================
	//  Fetch
	// =========================================================================

	/**
	 * Derives a deterministic 1-of-2 Sui multisig from the shared-custody key
	 * and the user's public key.
	 *
	 * Each key has weight `1`, and either key can authorize the multisig because
	 * the threshold is `1`. The scheme flag byte selects how each key is parsed,
	 * so the user key can be an Ed25519, Secp256k1, Secp256r1, zkLogin, passkey or
	 * ML-DSA-65 key. The user key may also be 32 raw Ed25519 bytes without a flag;
	 * every other scheme needs its flag. ML-DSA-65 needs `@mysten/sui` 2.36.0 or
	 * later; earlier versions reject its flag.
	 *
	 * The returned address is the custody address, not the user's account address.
	 * Do not authenticate a user by hashing `userPublicKey`: an account can sign
	 * with an address-alias key that hashes to a different address, and can remove
	 * its original key. Verify the account's signature on a node with address
	 * aliases checked.
	 *
	 * @param inputs - User public key bytes with their Sui scheme flag, or 32 raw
	 * Ed25519 bytes.
	 * @returns The derived `MultiSigPublicKey` and its corresponding Sui address.
	 * @throws `Error` when either public key is missing, has the wrong length or
	 * encoding for its scheme, or has a scheme flag that cannot be a multisig
	 * member. Throws when both keys are the same. A corrupt key with a valid
	 * length and encoding is not detected.
	 */
	getMultisigForUser(inputs: ApiMultisigUserBody): MultisigData {
		const userPublicKey = new Uint8Array(inputs.userPublicKey);

		// @dev: `client` verifies zkLogin members from `@mysten/sui` 2.37.0. It is
		// not in the parameter type of earlier versions, so it goes in a variable.
		const members = {
			threshold: 1,
			client: this.api.client,
			publicKeys: [
				{
					publicKey: MultisigApi.memberPublicKeyFromSuiBytes(
						fromBase64(this.sharedCustodyAddresses.publicKey)
					),
					weight: 1,
				},
				{
					publicKey:
						userPublicKey.length === Ed25519PublicKey.SIZE
							? new Ed25519PublicKey(userPublicKey)
							: MultisigApi.memberPublicKeyFromSuiBytes(userPublicKey),
					weight: 1,
				},
			],
		};
		const publicKey = MultiSigPublicKey.fromPublicKeys(members);

		return { publicKey, address: publicKey.toSuiAddress() };
	}

	// =========================================================================
	//  Private Helpers
	// =========================================================================

	/** Parses a scheme-flagged public key that can be a member of a multisig. */
	private static memberPublicKeyFromSuiBytes(suiBytes: Uint8Array): PublicKey {
		const flag = suiBytes[0];
		const scheme = SIGNATURE_FLAG_TO_SCHEME[flag as SignatureFlag];
		if (!scheme || scheme === "MultiSig") {
			throw new Error(
				`unsupported scheme flag \`${flag}\` for a multisig member public key`
			);
		}

		const publicKey = publicKeyFromSuiBytes(suiBytes);
		if (!MultisigApi.isWellFormedKey(scheme, suiBytes.slice(1))) {
			throw new Error(`malformed ${scheme} public key`);
		}
		return publicKey;
	}

	/**
	 * Checks what the `@mysten/sui` key constructors accept without an error: they
	 * only check the length of a compressed curve point, and they pad or truncate
	 * a zkLogin identifier. Either would derive a custody address that the user
	 * cannot sign for.
	 */
	private static isWellFormedKey(
		scheme: SignatureScheme,
		keyBytes: Uint8Array
	): boolean {
		switch (scheme) {
			case "Secp256k1":
			case "Secp256r1":
			case "Passkey":
				return keyBytes[0] === 2 || keyBytes[0] === 3;
			case "ZkLogin": {
				const issuerLength = keyBytes[0];
				if (!issuerLength) {
					return false;
				}
				const seedStart = 1 + issuerLength;
				const canonical = toZkLoginPublicIdentifier(
					BigInt(`0x${toHex(keyBytes.slice(seedStart))}`),
					new TextDecoder().decode(keyBytes.slice(1, seedStart)),
					{ legacyAddress: false }
				);
				return toBase64(canonical.toRawBytes()) === toBase64(keyBytes);
			}
			default:
				return true;
		}
	}
}
