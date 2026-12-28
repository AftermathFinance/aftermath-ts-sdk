import type { SuiEvent } from "@mysten/sui/jsonRpc";
import {
	Transaction,
	type TransactionArgument,
} from "@mysten/sui/transactions";
import { EventsApiHelpers } from "../../../general/apiHelpers/eventsApiHelpers";
import { TransactionsApiHelpers } from "../../../general/apiHelpers/transactionsApiHelpers";
import type { AftermathApi } from "../../../general/providers/aftermathApi";
import { Helpers } from "../../../general/utils";
import type {
	AnyObjectType,
	EventsInputs,
	EventsWithCursor,
	FaucetAddresses,
	ObjectId,
} from "../../../types";
import { Coin } from "../../coin";
import type { CoinType } from "../../coin/coinTypes";
import { Sui } from "../../sui";
import type {
	ApiFaucetMintSuiFrenBody,
	ApiFaucetRequestBody,
	FaucetAddCoinEvent,
	FaucetMintCoinEvent,
} from "../faucetTypes";
import { FaucetApiCasting } from "./faucetApiCasting";
import type {
	FaucetAddCoinEventOnChain,
	FaucetMintCoinEventOnChain,
} from "./faucetApiCastingTypes";

/**
 * Provides faucet transaction builders and event queries for `AftermathApi`.
 *
 * The transaction methods use the configured faucet and SuiFrens addresses,
 * while the event methods query and cast the corresponding on-chain events.
 */
export class FaucetApi {
	// =========================================================================
	//  Constants
	// =========================================================================

	private static readonly constants = {
		moduleNames: {
			faucet: "faucet",
			events: "events",
			suiFrensGenesisWrapper: "genesis_wrapper",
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
	 * Move event type strings used by the faucet event queries.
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
	 * @param api - Provider that supplies faucet addresses, event queries, and coin helpers.
	 * @throws `Error` when the provider does not include the required faucet addresses.
	 */
	constructor(private readonly api: AftermathApi) {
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
	//  Inspections
	// =========================================================================

	/**
	 * Fetches the coin types registered with the faucet.
	 *
	 * The method reads every page of `AddedCoin` events and returns each coin
	 * type in full, `0x`-prefixed form.
	 *
	 * @returns The registered faucet coin types.
	 *
	 * @deprecated Removed in 7.0: it reads `AddedCoin` events over JSON-RPC,
	 * which Sui fullnodes no longer serve. Instead, read the faucet object's
	 * dynamic fields with
	 * `client.core.listDynamicFields({ parentId: addresses.objects.faucet })`
	 * and take the coin type from each field's `valueType`, `FaucetCoin<T>`.
	 * This works on every supported `@mysten/sui` 2.x. `AddedCoin` events are
	 * older than fullnode retention, so an event query no longer returns them.
	 * See the
	 * [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
	 */
	public fetchSupportedCoins = async (): Promise<CoinType[]> => {
		const addCoinEvents = await this.api.Events().fetchAllEvents({
			fetchEventsFunc: this.fetchAddCoinEvents,
		});
		return addCoinEvents.map((event) => event.coinType);
	};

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

	/**
	 * Adds a `mint_and_keep` Move call for a SuiFren.
	 *
	 * The payment coin may be an object ID or an argument from the supplied
	 * transaction. The method mutates `inputs.tx` and leaves the minted result in
	 * the transaction for the caller to compose.
	 *
	 * @param inputs.tx - Transaction to mutate.
	 * @param inputs.suiPaymentCoinId - SUI payment coin object ID or transaction argument.
	 * @param inputs.suiFrenType - SuiFren object type to mint.
	 * @returns The result of the added Move call.
	 *
	 * @deprecated SuiFrens is retired and removed in aftermath-ts-sdk 7.0, with
	 * no replacement. See the
	 * [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
	 */
	public mintSuiFrenTx = (inputs: {
		tx: Transaction;
		suiPaymentCoinId: ObjectId | TransactionArgument;
		suiFrenType: AnyObjectType;
	}) => {
		const { tx, suiPaymentCoinId, suiFrenType } = inputs;

		return tx.moveCall({
			target: TransactionsApiHelpers.createTxTarget(
				this.addresses.packages.suiFrensGenesisWrapper,
				FaucetApi.constants.moduleNames.suiFrensGenesisWrapper,
				"mint_and_keep"
			),
			typeArguments: [suiFrenType],
			arguments: [
				tx.object(this.addresses.objects.suiFrensMint), // Mint
				tx.object(Sui.constants.addresses.suiClockId), // Clock
				typeof suiPaymentCoinId === "string"
					? tx.object(suiPaymentCoinId)
					: suiPaymentCoinId, // Coin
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

	/**
	 * Fetches a SUI payment coin and builds a SuiFren mint transaction.
	 *
	 * The payment amount is taken from `mintFee`, and the returned transaction
	 * sets `walletAddress` as its sender.
	 *
	 * @param inputs - Mint fee, SuiFren type, and wallet that signs the transaction.
	 * @returns A promise for the transaction that pays the fee and mints the SuiFren.
	 *
	 * @deprecated SuiFrens is retired and removed in aftermath-ts-sdk 7.0, with
	 * no replacement. See the
	 * [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
	 */
	public fetchBuildMintSuiFrenTx = async (inputs: ApiFaucetMintSuiFrenBody) => {
		const { walletAddress, mintFee, suiFrenType } = inputs;

		const tx = new Transaction();
		tx.setSender(walletAddress);

		const suiPaymentCoinId = await this.api.Coin().fetchCoinWithAmountTx({
			tx,
			walletAddress,
			coinType: Coin.constants.suiCoinType,
			coinAmount: mintFee,
		});

		this.mintSuiFrenTx({ tx, suiPaymentCoinId, suiFrenType });

		return tx;
	};

	// =========================================================================
	//  Events
	// =========================================================================

	/**
	 * Fetches faucet coin-mint events with cursor pagination.
	 *
	 * The query reads every event from the faucet's `events` module and keeps
	 * the generic `MintedCoin<T>` events. Pages without a match are skipped, so a
	 * returned page is empty only at the end of the history, and it can hold
	 * fewer than `limit` events.
	 *
	 * @param inputs - Optional event cursor and page limit.
	 * @returns The cast mint events and the next pagination cursor.
	 *
	 * @deprecated Removed in 7.0: it reads events over JSON-RPC, which Sui
	 * fullnodes no longer serve. Use
	 * `client.core.listEvents({ filter: { eventType: eventTypes.mintCoin } })`,
	 * available in `@mysten/sui` 2.23.1 and later. Fullnodes keep only recent
	 * history. Use the default ascending order and pass each page's `endCursor`
	 * as `after` while `hasNextPage` is true; the scan starts at the oldest
	 * retained checkpoint and ends cleanly. With an older `@mysten/sui` 2.x
	 * there is no replacement on 6.x; it is available after upgrading to 7.x /
	 * `@mysten/sui` 3. See the
	 * [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
	 */
	public fetchMintCoinEvents = (
		inputs: EventsInputs
	): Promise<EventsWithCursor<FaucetMintCoinEvent>> =>
		this.fetchCastFaucetEvents<FaucetMintCoinEventOnChain, FaucetMintCoinEvent>(
			inputs,
			this.eventTypes.mintCoin,
			FaucetApiCasting.faucetMintCoinEventFromOnChain
		);

	/**
	 * Fetches faucet coin-registration events with cursor pagination.
	 *
	 * The query reads every event from the faucet's `events` module and keeps
	 * the generic `AddedCoin<T>` events. Pages without a match are skipped, so a
	 * returned page is empty only at the end of the history, and it can hold
	 * fewer than `limit` events.
	 *
	 * @param inputs - Optional event cursor and page limit.
	 * @returns The cast registration events and the next pagination cursor.
	 *
	 * @deprecated Removed in 7.0: it reads events over JSON-RPC, which Sui
	 * fullnodes no longer serve. To list the coins the faucet can mint, read
	 * the faucet object's dynamic fields with
	 * `client.core.listDynamicFields({ parentId: addresses.objects.faucet })`
	 * and take the coin type from each field's `valueType`, `FaucetCoin<T>`.
	 * This works on every supported `@mysten/sui` 2.x. `AddedCoin` events are
	 * older than fullnode retention, so an event query no longer returns them.
	 * See the
	 * [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
	 */
	public fetchAddCoinEvents = (
		inputs: EventsInputs
	): Promise<EventsWithCursor<FaucetAddCoinEvent>> =>
		this.fetchCastFaucetEvents<FaucetAddCoinEventOnChain, FaucetAddCoinEvent>(
			inputs,
			this.eventTypes.addCoin,
			FaucetApiCasting.faucetAddCoinEventFromOnChain
		);

	// =========================================================================
	//  Private Methods
	// =========================================================================

	private readonly fetchCastFaucetEvents = async <EventOnChain, EventType>(
		inputs: EventsInputs | undefined,
		eventType: AnyObjectType,
		castEvent: (eventOnChain: EventOnChain) => EventType
	): Promise<EventsWithCursor<EventType>> => {
		const genericPrefix = `${Helpers.addLeadingZeroesToType(eventType)}<`;
		let cursor: EventsInputs["cursor"] = inputs?.cursor ?? undefined;
		while (true) {
			const page = await this.api
				.Events()
				.fetchCastEventsWithCursor<SuiEvent, SuiEvent>({
					...inputs,
					cursor,
					query: {
						MoveEventModule: {
							package: this.addresses.packages.faucet,
							module: FaucetApi.constants.moduleNames.events,
						},
					},
					eventFromEventOnChain: (event) => event,
				});
			const events = page.events.flatMap((event) =>
				Helpers.addLeadingZeroesToType(event.type).startsWith(genericPrefix)
					? [castEvent(event as EventOnChain)]
					: []
			);
			const { nextCursor } = page;
			const repeatsCursor =
				nextCursor !== null &&
				cursor !== undefined &&
				nextCursor.txDigest === cursor.txDigest &&
				String(nextCursor.eventSeq) === String(cursor.eventSeq);
			if (
				events.length > 0 ||
				page.events.length === 0 ||
				nextCursor === null ||
				repeatsCursor
			) {
				return { events, nextCursor: repeatsCursor ? null : nextCursor };
			}
			cursor = nextCursor;
		}
	};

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
