/**
 * Thrown when a faucet helper is created without being configured for Sui
 * testnet.
 *
 * The Aftermath faucet is deployed only on testnet. `Aftermath.Faucet()`,
 * `new Faucet(config, api)` and `AftermathApi.Faucet()` throw this error at
 * construction, so a mainnet integration fails before its first request:
 *
 * - `new Faucet(config)` requires `config.network` to be `"TESTNET"`. An
 *   omitted network is rejected, even with a custom `baseUrl`.
 * - A `SuiGrpcClient`, whether passed to `new Faucet(config, api)` through
 *   `api` or used by `AftermathApi.Faucet()`, must have `network` set to
 *   exactly `"testnet"`. Build a custom testnet client with
 *   `network: "testnet"`.
 */
export class FaucetNetworkError extends Error {
	/**
	 * The network the faucet helper was configured for, such as `MAINNET` or
	 * a client's `mainnet`, or `undefined` when no network was configured.
	 */
	readonly network: string | undefined;

	/**
	 * Which setting was wrong: `config` for the caller configuration's
	 * `network`, or `client` for the `SuiGrpcClient`'s `network` label.
	 */
	readonly source: "config" | "client";

	/**
	 * Creates the error for a missing or non-testnet network.
	 *
	 * @param network - The configured network, as passed to the helper, or
	 * `undefined` when none was configured.
	 * @param source - Whether `network` came from the caller configuration or
	 * from the `SuiGrpcClient`. Defaults to `config`.
	 */
	constructor(
		network: string | undefined,
		source: "config" | "client" = "config"
	) {
		super(
			source === "client"
				? `The Aftermath faucet is only available on testnet, but the SuiGrpcClient's network is "${network}". Build the client with network: "testnet".`
				: `The Aftermath faucet is only available on testnet, but this helper is configured for ${network ?? "no network"}. Pass network: "TESTNET", for example Aftermath.create({ network: "TESTNET" }).`
		);
		Object.setPrototypeOf(this, new.target.prototype);
		this.name = "FaucetNetworkError";
		this.network = network;
		this.source = source;
	}
}

/**
 * Checks whether a value is a `FaucetNetworkError` instance.
 *
 * @param error - The value to test.
 * @returns `true` when `error` is a `FaucetNetworkError`.
 */
export function isFaucetNetworkError(
	error: unknown
): error is FaucetNetworkError {
	return error instanceof FaucetNetworkError;
}
