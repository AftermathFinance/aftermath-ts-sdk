import type { SuiAddress, Timestamp } from "../../types";

/**
 * What a signed terms message authorizes.
 *
 * - `"account"`: read the account's private data, cancel its DCA and limit
 *   orders, and manage its referrals. Lasts at most 24 hours.
 * - `"gas-pool"`: have a gas pool sponsor the account's transactions, and build
 *   the ones that set up Gas Credit and one-click trading. Lasts at most 30 days
 *   on its own, or 24 hours together with `"account"`.
 */
export type UserDataTermsScope = "account" | "gas-pool";

/**
 * Request body for the message a wallet signs to authorize requests.
 */
export interface ApiUserDataTermsMessageBody {
	/**
	 * The account that will send the requests. With an address alias, this is
	 * not the address of the key that signs.
	 */
	walletAddress: SuiAddress;
	/**
	 * What the signed message will authorize. Name only the scopes you need, and
	 * at least one.
	 */
	scopes: readonly UserDataTermsScope[];
}

/**
 * The message a wallet signs to authorize requests, and how long it lasts.
 */
export interface ApiUserDataTermsMessageResponse {
	/**
	 * The text to sign, as the UTF-8 bytes of a Sui personal message. Sign it
	 * unchanged.
	 */
	message: string;
	/**
	 * When the message was issued, in Unix milliseconds on the server's clock.
	 */
	issuedTimestampMs: Timestamp;
	/**
	 * When the API stops accepting the message, in Unix milliseconds on the
	 * server's clock. Subtract `issuedTimestampMs` for the lifetime when this
	 * device's clock may be wrong.
	 */
	expirationTimestampMs: Timestamp;
}

/**
 * A signed terms message. Send `walletAddress`, `bytes` and `signature` with
 * each request that takes them.
 */
export interface UserDataSignedTerms {
	/**
	 * The account that the message authorizes.
	 */
	walletAddress: SuiAddress;
	/**
	 * Base64 of the UTF-8 bytes of the signed message.
	 */
	bytes: string;
	/**
	 * The wallet's signature over `bytes`.
	 */
	signature: string;
	/**
	 * When the API stops accepting the message, in Unix milliseconds on this
	 * device's clock. Not part of the request.
	 */
	expiresAtMs: Timestamp;
}

/**
 * Request body for creating or updating a wallet's public key in Aftermath's
 * backend. The `bytes` and `signature` fields carry proof of wallet ownership.
 */
export interface ApiUserDataCreateUserBody {
	/**
	 * The user's Sui wallet address.
	 */
	walletAddress: SuiAddress;
	/**
	 * Base64 of the UTF-8 bytes of the message that the user signed. Get it from
	 * `UserData.signTermsMessage`.
	 */
	bytes: string;
	/**
	 * Signature created by signing `bytes`.
	 */
	signature: string;
}

/**
 * Request body for fetching a wallet's stored public key.
 */
export interface ApiUserDataPublicKeyBody {
	/**
	 * The user's Sui wallet address.
	 */
	walletAddress: SuiAddress;
}
