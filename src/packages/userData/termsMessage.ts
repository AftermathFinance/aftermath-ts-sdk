import { normalizeSuiAddress } from "@mysten/sui/utils";
import type { Timestamp, Url } from "../../types";
import type {
	ApiUserDataTermsMessageBody,
	ApiUserDataTermsMessageResponse,
} from "./userDataTypes";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * How far the API's clock may be ahead of this device's. It allows for a device
 * whose clock is up to three days behind. A larger gap could be a message dated
 * in the future, which would start working later without the user knowing.
 */
const MAX_CLOCK_AHEAD_MS = 3 * DAY_MS;

const NONCE_LABEL = "Nonce: ";
const NONCE_LINE = 7;
const NONCE_REGEX = /^[A-Za-z0-9-]{8,64}$/;

const refusal = (reason: string): Error =>
	new Error(`refusing to sign the terms message: ${reason}`);

/**
 * Throws unless the API answered with exactly the terms message that was asked
 * for, so that the API cannot choose what a wallet signs.
 *
 * Only the nonce and the two times are the API's to choose, and the times only
 * within limits. Everything else is compared with text built here: the host of
 * `apiBaseUrl`, the account, the scopes and the fixed lines of message version 1.
 *
 * @param inputs.response - The API's answer.
 * @param inputs.request - The account and the scopes that were asked for.
 * @param inputs.apiBaseUrl - The API host that the message must name.
 * @param inputs.requestedAtMs - When the message was asked for, on this device's
 * clock.
 */
export const assertTermsMessage = (inputs: {
	response: ApiUserDataTermsMessageResponse;
	request: ApiUserDataTermsMessageBody;
	apiBaseUrl: Url;
	requestedAtMs: Timestamp;
}): void => {
	const { message, issuedTimestampMs, expirationTimestampMs } = inputs.response;
	const { walletAddress } = inputs.request;
	if (typeof message !== "string") {
		throw refusal("the API returned no text");
	}

	if (
		!(
			Number.isSafeInteger(issuedTimestampMs) &&
			Number.isSafeInteger(expirationTimestampMs) &&
			issuedTimestampMs >= 0
		)
	) {
		throw refusal("its times are not Unix times in whole milliseconds");
	}

	const scopes = [...new Set(inputs.request.scopes)].sort().join(" ");
	const maxLifetimeMs = scopes === "gas-pool" ? 30 * DAY_MS : DAY_MS;
	const latestIssueMs = inputs.requestedAtMs + MAX_CLOCK_AHEAD_MS;
	if (expirationTimestampMs > latestIssueMs + maxLifetimeMs) {
		throw refusal("it expires too far ahead of this device's clock");
	}
	if (issuedTimestampMs > latestIssueMs) {
		throw refusal("it was issued too far ahead of this device's clock");
	}
	const lifetimeMs = expirationTimestampMs - issuedTimestampMs;
	if (!(lifetimeMs > 0 && lifetimeMs <= maxLifetimeMs)) {
		throw refusal(
			`it must expire within ${maxLifetimeMs / DAY_MS} day(s) of its issue time`
		);
	}

	const lines = message.split("\n");
	const nonce = lines[NONCE_LINE]?.slice(NONCE_LABEL.length) ?? "";
	const expectedLines = [
		`${new URL(inputs.apiBaseUrl).host} wants you to sign in with your Sui account:`,
		normalizeSuiAddress(walletAddress),
		"",
		"By signing, you accept the Aftermath Terms and Conditions. This is not a transaction and costs no gas.",
		"",
		"Version: 1",
		`Scope: ${scopes}`,
		`${NONCE_LABEL}${nonce}`,
		`Issued At: ${new Date(issuedTimestampMs).toISOString()}`,
		`Expiration Time: ${new Date(expirationTimestampMs).toISOString()}`,
	];
	const wrongLine = expectedLines.findIndex(
		(line, index) => line !== lines[index]
	);
	if (wrongLine !== -1) {
		throw refusal(
			`line ${wrongLine + 1} is not ${JSON.stringify(expectedLines[wrongLine])}`
		);
	}
	if (lines.length !== expectedLines.length) {
		throw refusal("it has extra lines");
	}
	if (!NONCE_REGEX.test(nonce)) {
		throw refusal("its nonce is not 8 to 64 letters, digits or hyphens");
	}
};
