import { Transaction } from "@mysten/sui/transactions";
import { EventsApiHelpers } from "../../../general/apiHelpers/eventsApiHelpers";
import { TransactionsApiHelpers } from "../../../general/apiHelpers/transactionsApiHelpers";
import type { AftermathApi } from "../../../general/providers/aftermathApi";
import type { AnyObjectType, FaucetAddresses } from "../../../types";
import type { CoinType } from "../../coin/coinTypes";
import { FaucetNetworkError } from "../faucetNetworkError";
import type { ApiFaucetRequestBody } from "../faucetTypes";

/**
 * Provides testnet faucet transaction builders for `AftermathApi`.
 *
 * The transaction methods use the configured faucet addresses. `eventTypes`
 * holds the faucet's Move event types, for example to pass as the
 * `eventType` filter of `client.core.listEvents`.
 */
export class FaucetApi {
	// =========================================================================
	//  Constants
	// =========================================================================

	private static readonly constants = {
		moduleNames: {
			faucet: "faucet",
			events: "events",
		},
		eventNames: {
			mintCoin: "MintedCoin",
			addCoin: "AddedCoin",
		},
	};

	// =========================================================================
	//  Class Members
	// =========================================================================

	/**
	 * Package and shared-object addresses used by faucet transactions.
	 */
	public readonly addresses: FaucetAddresses;

	/**
	 * Move event type strings emitted by the faucet package.
	 */
	public readonly eventTypes: {
		mintCoin: AnyObjectType;
		addCoin: AnyObjectType;
	};

	// =========================================================================
	//  Constructor
	// =========================================================================

	/**
	 * Creates a faucet API helper from an Aftermath provider.
	 *
	 * @param api - Provider that supplies the faucet addresses.
	 * @throws `FaucetNetworkError` when `api.client.network` is not exactly
	 * `testnet`, including a custom client built with another network label.
	 * @throws `Error` when the provider does not include the required faucet addresses.
	 */
	constructor(private readonly api: AftermathApi) {
		if (this.api.client.network !== "testnet") {
			throw new FaucetNetworkError(String(this.api.client.network), "client");
		}
		const addresses = this.api.addresses.faucet;
		if (!addresses) {
			throw new Error("not all required addresses have been set in provider");
		}

		this.addresses = addresses;

		this.eventTypes = {
			mintCoin: this.mintCoinEventType(),
			addCoin: this.addCoinEventType(),
		};
	}

	// =========================================================================
	//  Transaction Commands
	// =========================================================================

	/**
	 * Mints `coinType`'s configured default amount and returns the resulting
	 * `Coin<T>`. Use {@link buildRequestCoinTx} to mint and transfer it to a
	 * wallet in one transaction.
	 *
	 * @param inputs.tx - Transaction to mutate.
	 * @param inputs.coinType - Coin type to mint.
	 * @returns The transaction result containing the minted coin.
	 */
	public requestCoinTx = (inputs: { tx: Transaction; coinType: CoinType }) => {
		const { tx, coinType } = inputs;

		return tx.moveCall({
			target: TransactionsApiHelpers.createTxTarget(
				this.addresses.packages.faucet,
				FaucetApi.constants.moduleNames.faucet,
				"mint"
			),
			typeArguments: [coinType],
			arguments: [
				tx.object(this.addresses.objects.faucet),
				tx.object(this.addresses.objects.config),
			],
		});
	};

	// =========================================================================
	//  Transaction Builders
	// =========================================================================

	/**
	 * Builds a transaction that mints and transfers one faucet coin.
	 *
	 * The returned transaction sets `walletAddress` as sender and recipient.
	 *
	 * @param inputs - Coin type to mint and wallet that receives it.
	 * @returns A new transaction containing the mint and transfer commands.
	 */
	public buildRequestCoinTx = (inputs: ApiFaucetRequestBody): Transaction => {
		const { walletAddress, coinType } = inputs;

		const tx = new Transaction();
		tx.setSender(walletAddress);

		const coin = this.requestCoinTx({ tx, coinType });
		tx.transferObjects([coin], walletAddress);

		return tx;
	};

	// =========================================================================
	//  Private Methods
	// =========================================================================

	// =========================================================================
	//  Event Types
	// =========================================================================

	private readonly mintCoinEventType = () => {
		return EventsApiHelpers.createEventType(
			this.addresses.packages.faucet,
			FaucetApi.constants.moduleNames.events,
			FaucetApi.constants.eventNames.mintCoin
		);
	};

	private readonly addCoinEventType = () => {
		return EventsApiHelpers.createEventType(
			this.addresses.packages.faucet,
			FaucetApi.constants.moduleNames.events,
			FaucetApi.constants.eventNames.addCoin
		);
	};
}
