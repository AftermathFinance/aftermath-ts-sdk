import type { Transaction } from "@mysten/sui/transactions";
import type { AftermathApi } from "../../general/providers";
import { Caller } from "../../general/utils/caller";
import type { ApiFaucetRequestBody, CallerConfig, CoinType } from "../../types";
import { FaucetNetworkError } from "./faucetNetworkError";

/**
 * Provides the high-level faucet API for supported coins and faucet
 * transactions on Sui testnet.
 *
 * The faucet is deployed only on testnet. Creating this facade for any other
 * network throws `FaucetNetworkError`.
 */
export class Faucet extends Caller {
	// =========================================================================
	//  Constructor
	// =========================================================================

	/**
	 * Creates a faucet facade.
	 *
	 * @param config - Optional caller configuration, such as the network and access token.
	 * @param api - Optional provider used to build faucet transactions.
	 * @throws `FaucetNetworkError` when `config.network` is set to a network
	 * other than `TESTNET`.
	 */
	constructor(
		config?: CallerConfig,
		public readonly api?: AftermathApi
	) {
		if (config?.network !== undefined && config.network !== "TESTNET") {
			throw new FaucetNetworkError(config.network);
		}
		super(config, "faucet");
	}

	// =========================================================================
	//  Inspections
	// =========================================================================

	/**
	 * Fetches the coin types currently supported by the faucet.
	 *
	 * @returns A promise for the supported coin type strings.
	 */
	public getSupportedCoins(): Promise<CoinType[]> {
		return this.fetchApi("supported-coins");
	}

	// =========================================================================
	//  Transactions
	// =========================================================================

	/**
	 * Builds a transaction that mints and transfers one faucet coin.
	 *
	 * @param inputs - Coin type to mint and wallet that receives it.
	 * @returns A transaction ready for the wallet to sign and execute.
	 * @throws `Error` when this facade was created without an `AftermathApi` instance.
	 */
	public getRequestCoinTransaction(inputs: ApiFaucetRequestBody): Transaction {
		return this.faucetApi().buildRequestCoinTx(inputs);
	}

	// =========================================================================
	//  Private Helpers
	// =========================================================================

	private readonly faucetApi = () => {
		const faucet = this.api?.Faucet();
		if (!faucet) {
			throw new Error("missing AftermathApi instance");
		}
		return faucet;
	};
}
