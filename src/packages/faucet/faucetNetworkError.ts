/**
 * Thrown when a faucet helper is created for a network other than Sui
 * testnet.
 *
 * The Aftermath faucet is deployed only on testnet. `Aftermath.Faucet()`,
 * `new Faucet(config)` and `AftermathApi.Faucet()` throw this error when they
 * are configured for any other network, so a mainnet integration fails at
 * construction instead of at the first request.
 */
export class FaucetNetworkError extends Error {
	/** The network the faucet helper was configured for, such as `MAINNET`. */
	readonly network: string;

	/**
	 * Creates the error for a non-testnet network.
	 *
	 * @param network - The configured network, as passed to the helper.
	 */
	constructor(network: string) {
		super(
			`The Aftermath faucet is only available on testnet, but this helper is configured for ${network}. Use Aftermath.create({ network: "TESTNET" }).`
		);
		Object.setPrototypeOf(this, new.target.prototype);
		this.name = "FaucetNetworkError";
		this.network = network;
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
