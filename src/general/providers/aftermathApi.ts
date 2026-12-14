import type { SuiGrpcClient } from "@mysten/sui/grpc";
import { CoinApi } from "../../packages/coin/api/coinApi";
import { DcaApi } from "../../packages/dca/api/dcaApi";
import { FarmsApi } from "../../packages/farms/api/farmsApi";
import { FaucetApi } from "../../packages/faucet/api/faucetApi";
import { LimitOrdersApi } from "../../packages/limitOrders/api/limitOrdersApi";
import { MultisigApi } from "../../packages/multisig/api/multisigApi";
import { NftAmmApi } from "../../packages/nftAmm/api/nftAmmApi";
import { PerpetualsApi } from "../../packages/perpetuals/api/perpetualsApi";
import { PoolsApi } from "../../packages/pools/api/poolsApi";
import { ReferralVaultApi } from "../../packages/referralVault/api/referralVaultApi";
import { RouterApi } from "../../packages/router/api/routerApi";
import { StakingApi } from "../../packages/staking/api/stakingApi";
import { SuiApi } from "../../packages/sui/api/suiApi";
import { SuiFrensApi } from "../../packages/suiFrens/api/suiFrensApi";
import { DynamicFieldsApiHelpers } from "../apiHelpers/dynamicFieldsApiHelpers";
import { EventsApiHelpers } from "../apiHelpers/eventsApiHelpers";
import { InspectionsApiHelpers } from "../apiHelpers/inspectionsApiHelpers";
import { ObjectsApiHelpers } from "../apiHelpers/objectsApiHelpers";
import { TransactionsApiHelpers } from "../apiHelpers/transactionsApiHelpers";
import { NftsApi } from "../nfts/nftsApi";
import type { ConfigAddresses } from "../types/configTypes";
import type {
	MoveErrorsInterface,
	TranslatedMoveError,
} from "../types/moveErrorsInterface";
import type { SuiJsonRpcClientLike } from "../types/suiJsonRpcTypes";
import { Helpers } from "../utils";
import { WalletApi } from "../wallet/walletApi";

/**
 * The `AftermathApi` class is a low-level factory and reference point for
 * interacting directly with underlying API modules such as `PoolsApi` and
 * `StakingApi`. It binds a configured `SuiGrpcClient` to the network-specific
 * package and object addresses supplied by the caller.
 *
 * Constructing this class performs no network I/O. The accessor methods create
 * helper instances, and those helpers perform requests when their methods run.
 * A helper that needs an omitted address section throws during construction.
 *
 * @example
 * ```typescript
 * import { AftermathApi, type ConfigAddresses } from "aftermath-ts-sdk";
 * import { SuiGrpcClient } from "@mysten/sui/grpc";
 *
 * const addresses: ConfigAddresses = {}; // populate for the selected network
 * const fullnodeUrl = "https://fullnode.mainnet.sui.io";
 *
 * const client = new SuiGrpcClient({
 *   network: "mainnet",
 *   baseUrl: fullnodeUrl,
 * });
 *
 * const afApi = new AftermathApi(client, addresses);
 * const suiApi = afApi.Sui();
 * ```
 *
 * Only if you call one of the three legacy helpers listed on
 * {@link AftermathApi.jsonRpcClient} do you need to supply a JSON-RPC client.
 * `@mysten/sui` 3 removed `SuiJsonRpcClient` and public fullnodes no longer
 * serve JSON-RPC, so pass your own object implementing
 * `SuiJsonRpcClientLike` against a node that still serves it:
 *
 * @example
 * ```typescript
 * import {
 *   AftermathApi,
 *   type ConfigAddresses,
 *   type SuiJsonRpcClientLike,
 * } from "aftermath-ts-sdk";
 * import { SuiGrpcClient } from "@mysten/sui/grpc";
 *
 * declare const myJsonRpcClient: SuiJsonRpcClientLike;
 *
 * const addresses: ConfigAddresses = {};
 * const client = new SuiGrpcClient({
 *   network: "mainnet",
 *   baseUrl: "https://fullnode.mainnet.sui.io",
 * });
 *
 * const afApi = new AftermathApi(client, addresses, myJsonRpcClient);
 * ```
 */
export class AftermathApi {
	// =========================================================================
	//  Helpers
	// =========================================================================

	/**
	 * Static helper references for quick usage without instantiating the class.
	 */
	public static helpers = {
		// =========================================================================
		//  General
		// =========================================================================

		/** Helpers for accessing or iterating over dynamic fields in Sui objects. */
		dynamicFields: DynamicFieldsApiHelpers,
		/** Helpers for working with Sui events and pagination. */
		events: EventsApiHelpers,
		/** Helpers for reading on-chain data in an "inspection" manner (designed for Summaries). */
		inspections: InspectionsApiHelpers,
		/** Helpers for retrieving and parsing Sui objects by ID or type. */
		objects: ObjectsApiHelpers,
		/** Helpers for reading transaction data (by digest, query, etc.). */
		transactions: TransactionsApiHelpers,

		// =========================================================================
		//  Utils
		// =========================================================================

		/** Helper for wallet-based operations, separate from the main `Wallet` classes. */
		wallet: WalletApi,

		// =========================================================================
		//  General Packages
		// =========================================================================

		/** Low-level direct coin operations, separate from the higher-level `Coin` class. */
		coin: CoinApi,
		/** Low-level Sui chain data ops, separate from the higher-level `Sui` class. */
		sui: SuiApi,
	};

	// =========================================================================
	//  Constructor
	// =========================================================================

	/**
	 * Constructs a new instance of the `AftermathApi`, binding the given Sui client
	 * to the known `addresses`.
	 *
	 * @param client - A `SuiGrpcClient` for on-chain queries and transactions.
	 * @param addresses - The config addresses (object IDs, package IDs, etc.) for the Aftermath protocol.
	 * @param jsonRpcClient - **Optional.** An object implementing
	 * `SuiJsonRpcClientLike` for a node that still serves JSON-RPC. Only used by the three legacy helpers listed on
	 * {@link AftermathApi.jsonRpcClient}; every other call goes over gRPC via
	 * `client`. Omit it unless you call one of those three — they then throw a
	 * descriptive error instead of failing against a deprecated protocol. See
	 * {@link AftermathApi.requireJsonRpcClient}.
	 */
	public constructor(
		/** Sui gRPC client used for low-level on-chain reads and transaction calls. */
		public readonly client: SuiGrpcClient,
		/** Package and object addresses for the same Sui network as `client`. */
		public readonly addresses: ConfigAddresses,
		/**
		 * The **remaining JSON-RPC surface** of this SDK, and an **optional**
		 * legacy add-on rather than a structural dependency — pass it only if you
		 * call one of the three helpers below. When it is absent they throw (see
		 * {@link AftermathApi.requireJsonRpcClient}); nothing else in the SDK
		 * reads it.
		 *
		 * `@mysten/sui` 3 removed `SuiJsonRpcClient`, and public Sui fullnodes
		 * no longer serve JSON-RPC, so `Aftermath.create()` does not supply this
		 * client. These helpers cannot be expressed with `SuiGrpcClient` without
		 * changing what they return to their callers:
		 *
		 * - `Events().fetchCastEventsWithCursor` — `suix_queryEvents` returns
		 *   `parsedJson` and `timestampMs` and pages by `EventId`; the gRPC
		 *   `client.core.listEvents` returns neither field (it returns BCS and
		 *   a transport-specific `json`), uses opaque string cursors, and
		 *   supports a narrower filter.
		 * - `Transactions().fetchTransactionsWithCursor` — returns
		 *   `SuiTransactionBlockResponse`s paged by digest; the gRPC
		 *   `client.core.listTransactions` returns `TransactionResult`s paged
		 *   by opaque string cursors.
		 * - `Sui().fetchSystemState` — gRPC has no `SuiSystemStateSummary`
		 *   equivalent (`core.getCurrentSystemState()` carries no validators, and
		 *   `ledgerService.getEpoch`'s validator shape omits several summary
		 *   fields). Already `@deprecated` with no internal callers.
		 *
		 * **This list is now exhaustive**, and `grep -rn "jsonRpcClient\." src/`
		 * returns exactly these three call sites. Neither of the first two is
		 * reachable from the Aftermath frontend.
		 *
		 * The object readers that used to be on this list — `Objects().fetchObject`
		 * / `fetchObjectGeneral` / `fetchObjectBatch` / `fetchOwnedObjects` and
		 * `DynamicFields().fetchDynamicFieldObject` — are **on gRPC as of plan
		 * 251**. gRPC's `json` view does differ in shape from JSON-RPC's
		 * `content.fields` (UIDs flattened, nested structs unwrapped,
		 * `vector<u8>` base64-encoded), but that is decidable per read site from
		 * the `*FieldsOnChain` interface already declared there, so no Move type
		 * layouts are needed — see `GrpcCasting`'s field-shape primitives.
		 */
		public readonly jsonRpcClient?: SuiJsonRpcClientLike
	) {}

	// =========================================================================
	//  Legacy JSON-RPC Access
	// =========================================================================

	/**
	 * Returns the optional {@link AftermathApi.jsonRpcClient}, throwing a
	 * descriptive error when it was not supplied.
	 *
	 * Used by the three helpers whose JSON-RPC filters, cursors and result
	 * shapes the gRPC queries do not match. The
	 * throw is deliberate: these helpers cannot degrade to an empty result
	 * without silently lying to their callers, and public Sui fullnodes no
	 * longer serve JSON-RPC, so a missing client is a configuration error worth
	 * naming rather than hiding.
	 *
	 * @param methodName - The public helper the caller invoked, e.g.
	 * `"Events().fetchCastEventsWithCursor"`. Named in the error message.
	 * @returns The configured JSON-RPC client.
	 * @throws If no `jsonRpcClient` was passed to the constructor.
	 */
	public requireJsonRpcClient = (methodName: string): SuiJsonRpcClientLike => {
		if (!this.jsonRpcClient) {
			throw new Error(
				`${methodName} requires a JSON-RPC client, which was not ` +
					"provided to `AftermathApi`. Only three helpers use JSON-RPC: " +
					"`Events().fetchCastEventsWithCursor`, " +
					"`Transactions().fetchTransactionsWithCursor` and the deprecated " +
					"`Sui().fetchSystemState`. Their filters, cursors and result " +
					"shapes differ from the gRPC `listEvents`, `listTransactions` and " +
					"system-state queries; every other call in this SDK goes over " +
					"gRPC. `@mysten/sui` 3 removed `SuiJsonRpcClient` and public Sui " +
					"fullnodes no longer serve JSON-RPC. Either pass an object " +
					"implementing `SuiJsonRpcClientLike` as `AftermathApi`'s third " +
					"constructor argument, or use the Aftermath API's own endpoints."
			);
		}
		return this.jsonRpcClient;
	};

	// =========================================================================
	//  Class Object Creation
	// =========================================================================

	// =========================================================================
	//  General
	// =========================================================================

	/**
	 * Creates a new `DynamicFieldsApiHelpers` instance for complex object field queries.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public DynamicFields = () => new DynamicFieldsApiHelpers(this);

	/**
	 * Creates a new `EventsApiHelpers` instance for querying Sui events.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Events = () => new EventsApiHelpers(this);

	/**
	 * Creates a new `InspectionsApiHelpers` instance for reading Summaries or inspection data.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Inspections = () => new InspectionsApiHelpers(this);

	/**
	 * Creates a new `ObjectsApiHelpers` instance for object retrieval/manipulation.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Objects = () => new ObjectsApiHelpers(this);

	/**
	 * Creates a new `TransactionsApiHelpers` instance for querying or parsing transaction data.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Transactions = () => new TransactionsApiHelpers(this);

	// =========================================================================
	//  Utils
	// =========================================================================

	/**
	 * Creates a new `WalletApi` instance for direct wallet-based operations (fetching balances, etc.).
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Wallet = () => new WalletApi(this);

	/**
	 * Creates a new `NftsApi` instance for retrieving and interacting with NFT data.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Nfts = () => new NftsApi(this);

	// =========================================================================
	//  General Packages
	// =========================================================================

	/**
	 * Creates a new `CoinApi` instance for detailed coin operations.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Coin = () => new CoinApi(this);

	/**
	 * Creates a new `SuiApi` instance for lower-level Sui chain interactions.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Sui = () => new SuiApi(this);

	// =========================================================================
	//  Aftermath Packages
	// =========================================================================

	/**
	 * Creates a new `PoolsApi` instance for pool-related interactions (AMM pools, liquidity, etc.).
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Pools = () => new PoolsApi(this);

	/**
	 * Creates a new `FaucetApi` instance for dispensing tokens on supported dev/test networks.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Faucet = () => new FaucetApi(this);

	/**
	 * Creates a new `SuiFrensApi` instance for special social or token gating utilities on Sui.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public SuiFrens = () => new SuiFrensApi(this);

	/**
	 * Creates a new `StakingApi` instance for advanced or direct staking operations on Sui.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Staking = () => new StakingApi(this);

	/**
	 * Creates a new `NftAmmApi` instance for NFT AMM logic (buy, sell, liquidity).
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public NftAmm = () => new NftAmmApi(this);

	/**
	 * Creates a new `ReferralVaultApi` instance for referral-based logic in Aftermath.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public ReferralVault = () => new ReferralVaultApi(this);

	/**
	 * Creates a new `PerpetualsApi` instance for futures or perpetual derivatives on Sui.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Perpetuals = () => new PerpetualsApi(this);

	/**
	 * Creates a new `FarmsApi` instance for yield farming or liquidity mining interactions.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Farms = () => new FarmsApi(this);

	/**
	 * Creates a new `DcaApi` instance for dollar-cost averaging logic.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Dca = () => new DcaApi(this);

	/**
	 * Creates a new `MultisigApi` instance for multi-signature address creation and management.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Multisig = () => new MultisigApi(this);

	/**
	 * Creates a new `LimitOrdersApi` instance for placing limit orders on supported DEX protocols.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public LimitOrders = () => new LimitOrdersApi(this);

	/**
	 * Creates a new `RouterApi` instance for best-price trade routing across multiple DEX liquidity sources.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Router = () => new RouterApi(this);

	// =========================================================================
	//  Helpers
	// =========================================================================

	/**
	 * Attempts to decode a Move error message into a structured error code,
	 * package ID, module name, and descriptive error string.
	 *
	 * @param inputs - An object containing the raw `errorMessage`.
	 * @returns An object with `errorCode`, `packageId`, `module`, and `error` if translation is successful, or `undefined`.
	 *
	 * @example
	 * ```typescript
	 * const errorDecoded = afApi.translateMoveErrorMessage({ errorMessage: "MoveAbort at ..." });
	 * if (errorDecoded) {
	 *   console.log(errorDecoded.errorCode, errorDecoded.error);
	 * }
	 * ```
	 */
	public translateMoveErrorMessage(inputs: {
		errorMessage: string;
	}): TranslatedMoveError | undefined {
		// @dev: packages that publish move error tables; order is significant: first match wins.
		const sources: MoveErrorsInterface[] = [
			this.Pools(),
			this.Staking(),
			this.Perpetuals(),
			this.Farms(),
			this.Router(),
		];

		for (const source of sources) {
			const translation = Helpers.translateMoveErrorMessage({
				errorMessage: inputs.errorMessage,
				moveErrors: source.moveErrors,
			});
			if (translation) {
				return translation;
			}
		}

		return undefined;
	}
}
