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
 * const coinApi = afApi.Coin();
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
	 */
	public constructor(
		/** Sui gRPC client used for low-level on-chain reads and transaction calls. */
		public readonly client: SuiGrpcClient,
		/** Package and object addresses for the same Sui network as `client`. */
		public readonly addresses: ConfigAddresses
	) {}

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

	// =========================================================================
	//  Aftermath Packages
	// =========================================================================

	/**
	 * Creates a new `PoolsApi` instance for pool-related interactions (AMM pools, liquidity, etc.).
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Pools = () => new PoolsApi(this);

	/**
	 * Creates a new `FaucetApi` instance for the Sui testnet faucet. Throws `FaucetNetworkError` unless `client.network` is `testnet`.
	 * @returns A helper bound to this `AftermathApi` instance.
	 */
	public Faucet = () => new FaucetApi(this);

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
