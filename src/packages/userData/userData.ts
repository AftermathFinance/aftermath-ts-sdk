import { toBase64 } from "@mysten/sui/utils";
import { Caller } from "../../general/utils/caller";
import type { CallerConfig, SignMessageCallback } from "../../types";
import { assertTermsMessage } from "./termsMessage";
import type {
	ApiUserDataCreateUserBody,
	ApiUserDataPublicKeyBody,
	ApiUserDataTermsMessageBody,
	ApiUserDataTermsMessageResponse,
	UserDataSignedTerms,
} from "./userDataTypes";

/**
 * The `UserData` class provides HTTP access to user public-key data and local
 * helpers for the messages used by authenticated Aftermath requests.
 */
export class UserData extends Caller {
	// =========================================================================
	//  Constructor
	// =========================================================================

	/**
	 * Creates a new instance of the `UserData` class for interacting with user data endpoints.
	 *
	 * @param config - Optional network, API host, access token, and API path.
	 */
	constructor(config?: CallerConfig) {
		super(config, "user-data");
	}

	// =========================================================================
	//  API
	// =========================================================================

	/**
	 * Retrieves the stored user public key (if any) for a given wallet address.
	 *
	 * @param inputs - An object implementing `ApiUserDataPublicKeyBody`, containing the user's wallet address.
	 * @returns A promise that resolves to a string representation of the user's public key, or `undefined` if none is found.
	 * @throws `AftermathTransportError` when the API request or response fails.
	 *
	 * @example
	 * ```typescript
	 * const afSdk = await Aftermath.create({ network: "MAINNET" });
	 *
	 * const userData = afSdk.UserData();
	 *
	 * const pubkey = await userData.getUserPublicKey({
	 *   walletAddress: "0x<address>"
	 * });
	 * console.log(pubkey); // "0x<hex_public_key>" or undefined
	 * ```
	 */
	public async getUserPublicKey(
		inputs: ApiUserDataPublicKeyBody
	): Promise<string | undefined> {
		return this.fetchApi<string | undefined, ApiUserDataPublicKeyBody>(
			"public-key",
			inputs
		);
	}

	/**
	 * Fetches the message a wallet signs to authorize requests.
	 *
	 * The message names the API host, the account and the scopes, and it expires.
	 * Sign its UTF-8 bytes as a Sui personal message, then send the base64 of
	 * those bytes and the signature with each request that takes `walletAddress`,
	 * `bytes` and `signature`. {@link signTermsMessage} does all of this.
	 *
	 * This method does not check the text that the API returns. Show it to the
	 * user before signing, or use {@link signTermsMessage}, which does check it.
	 *
	 * @param inputs - The account and the scopes to authorize.
	 * @param abortSignal - Optional caller-owned cancellation signal.
	 * @returns The text to sign, with its issue and expiration times.
	 * @throws `AftermathTransportError` when the API request or response fails.
	 *
	 * @example
	 * ```typescript
	 * const { message } = await sdk.UserData().getTermsMessage({
	 *   walletAddress: "0x<address>",
	 *   scopes: ["account"],
	 * });
	 * ```
	 */
	public async getTermsMessage(
		inputs: ApiUserDataTermsMessageBody,
		abortSignal?: AbortSignal
	): Promise<ApiUserDataTermsMessageResponse> {
		return this.fetchApi<
			ApiUserDataTermsMessageResponse,
			ApiUserDataTermsMessageBody
		>("terms-message", inputs, abortSignal);
	}

	/**
	 * Fetches the terms message, has the wallet sign it, and returns the fields
	 * that authenticated requests take.
	 *
	 * Sign once, reuse the result for every request its scopes cover, and sign
	 * again before `expiresAtMs`: the API refuses an expired message with error
	 * 2071. A zkLogin signature can stop working sooner, when its proof expires
	 * (error 2040). Whoever holds the result can make those requests as
	 * `walletAddress` until then, so store it like a password.
	 *
	 * The API supplies the text, so this method first checks that it is exactly
	 * the documented message for `walletAddress`, `scopes` and the host of the
	 * configured API base URL. If anything differs, it throws and does not call
	 * `signMessageCallback`. That includes a relative base URL, and one whose
	 * host is not the one the API names, such as a proxy: use
	 * {@link getTermsMessage} there. It also refuses a message issued more than
	 * three days ahead of this device's clock.
	 *
	 * @param inputs - The account, the scopes to authorize, and a callback that
	 * signs the bytes as a Sui personal message.
	 * @param abortSignal - Optional caller-owned signal that cancels the request
	 * for the message. It does not cancel `signMessageCallback`.
	 * @returns The signed message and when to stop using it.
	 * @throws `AftermathTransportError` when the API request or response fails,
	 * an `Error` when the message is not the expected one, or the error that
	 * `signMessageCallback` throws.
	 *
	 * @example
	 * ```typescript
	 * const { expiresAtMs, ...auth } = await sdk.UserData().signTermsMessage({
	 *   walletAddress,
	 *   scopes: ["account"],
	 *   signMessageCallback: ({ message }) => keypair.signPersonalMessage(message),
	 * });
	 *
	 * const { totalPoints } = await sdk.Rewards().getPoints(auth);
	 * ```
	 */
	public async signTermsMessage(
		inputs: ApiUserDataTermsMessageBody & {
			signMessageCallback: SignMessageCallback;
		},
		abortSignal?: AbortSignal
	): Promise<UserDataSignedTerms> {
		const { walletAddress, scopes, signMessageCallback } = inputs;
		const request = { walletAddress, scopes: [...scopes] };

		const requestedAtMs = Date.now();
		const response = await this.getTermsMessage(request, abortSignal);
		assertTermsMessage({
			response,
			request,
			apiBaseUrl: this.apiBaseUrl ?? "",
			requestedAtMs,
		});

		const messageBytes = new TextEncoder().encode(response.message);
		const { signature } = await signMessageCallback({ message: messageBytes });

		return {
			walletAddress,
			bytes: toBase64(messageBytes),
			signature,
			expiresAtMs:
				requestedAtMs +
				response.expirationTimestampMs -
				response.issuedTimestampMs,
		};
	}

	/**
	 * Creates or updates the stored public key for a wallet through the backend.
	 * This method sends the supplied signed bytes and signature; it does not sign
	 * the message or make a transaction.
	 *
	 * Get `walletAddress`, `bytes` and `signature` from {@link signTermsMessage}.
	 *
	 * @param inputs - Wallet address, serialized signed-message bytes, and the
	 * corresponding signature.
	 * @returns `true` when the backend accepts the signature. That does not prove
	 * that a key was stored: the key of an address alias is not. `false` is also a
	 * valid backend response.
	 * @throws `AftermathTransportError` when the API request or response fails.
	 *
	 * @example
	 * ```typescript
	 * const { expiresAtMs, ...auth } = await userData.signTermsMessage({
	 *   walletAddress: "0x<address>",
	 *   scopes: ["account"],
	 *   signMessageCallback,
	 * });
	 * const accepted = await userData.createUserPublicKey(auth);
	 * console.log("Was the signature accepted?", accepted);
	 * ```
	 */
	public async createUserPublicKey(
		inputs: ApiUserDataCreateUserBody
	): Promise<boolean> {
		return this.fetchApi<boolean, ApiUserDataCreateUserBody>(
			"save-public-key",
			inputs
		);
	}

	/**
	 * Builds the legacy account-creation message object locally.
	 *
	 * This method does not make a network request. Current authenticated
	 * requests use {@link signTermsMessage} instead.
	 *
	 * @returns An object with `action: "CREATE_USER_ACCOUNT"`.
	 *
	 * @example
	 * ```typescript
	 * const userData = new UserData();
	 * const msgToSign = userData.createUserAccountMessageToSign();
	 * console.log(msgToSign.action); // "CREATE_USER_ACCOUNT"
	 * // The user can then sign msgToSign with their private key.
	 * ```
	 */
	public createUserAccountMessageToSign() {
		return {
			action: "CREATE_USER_ACCOUNT",
		};
	}

	/**
	 * The constant that wallets signed before {@link getTermsMessage}. The API
	 * compares it byte for byte, so it must stay exactly this string: no JSON
	 * wrapper, action, date, or trailing whitespace.
	 *
	 * @deprecated This message has no expiration time, and the API will stop
	 * accepting it. Use {@link signTermsMessage} instead.
	 */
	public static readonly termsAndConditionsMessage =
		"Aftermath Terms and Conditions";

	/**
	 * Returns the constant Terms and Conditions message to sign as a personal
	 * message over its UTF-8 bytes. Until the API stops accepting it, it works
	 * wherever the message from {@link getTermsMessage} does.
	 *
	 * @deprecated This message has no expiration time, and the API will stop
	 * accepting it. Use {@link signTermsMessage} instead, or
	 * {@link getTermsMessage} to sign the message yourself.
	 * @returns The exact string to sign.
	 * This method does not make a network request.
	 *
	 * @example
	 * ```typescript
	 * const message = new UserData().createTermsAndConditionsMessage();
	 * const { bytes, signature } = await signPersonalMessage(
	 *   new TextEncoder().encode(message)
	 * );
	 * ```
	 */
	public createTermsAndConditionsMessage(): string {
		return UserData.termsAndConditionsMessage;
	}

	/**
	 * Generates a simple message object that the user should sign to confirm their agreement
	 * with the Terms and Conditions of the service.
	 *
	 * @deprecated af-fe no longer accepts the `{action:...}` wrapper and rejects
	 * it with error 2034. Use {@link signTermsMessage} instead.
	 * @returns An object with an `action` property set to "SIGN_TERMS_AND_CONDITIONS".
	 * This method does not make a network request.
	 */
	public createSignTermsAndConditionsMessageToSign(): {
		action: string;
	} {
		return {
			action: "SIGN_TERMS_AND_CONDITIONS",
		};
	}
}
