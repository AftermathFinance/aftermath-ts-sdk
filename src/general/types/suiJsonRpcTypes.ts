/*!
 * Copyright (c) Mysten Labs, Inc.
 * SPDX-License-Identifier: Apache-2.0
 *
 * Copied from @mysten/sui 2.16.0 (src/jsonRpc/types/generated.ts, generated
 * upstream from crates/sui-open-rpc/spec/openrpc.json, and
 * src/jsonRpc/types/params.ts). Modified by Aftermath: only the types this
 * SDK uses are kept, the generated-file banner and `RpcTypes.` prefixes are
 * removed, the types are wrapped in the `SuiJsonRpcTypes` namespace, the
 * `order` field docs are corrected, `SuiWithdrawFrom` gains the
 * `senderAllowance` variant that @mysten/wallet-standard 0.22 added to its
 * copy, and `SuiJsonRpcClientLike` is added.
 */
/**
 * The Sui JSON-RPC response and query types that `AftermathApi`'s legacy
 * JSON-RPC helpers and several public SDK types are built on, such as
 * `SuiJsonRpcTypes.SuiEvent` and `SuiJsonRpcTypes.SuiTransactionBlockResponse`.
 * `@mysten/sui` 3 no longer ships them. Several names (`ObjectOwner`,
 * `BalanceChange`, `TransactionEffects`, ...) also exist in `@mysten/sui` with
 * a different shape, so they are kept under this namespace.
 */
export declare namespace SuiJsonRpcTypes {
	export interface AccumulatorEvent {
		accumulatorObj: string;
		address: string;
		operation: AccumulatorOperation;
		ty: string;
		value: AccumulatorValue;
	}
	export type AccumulatorOperation = "merge" | "split";
	export type AccumulatorValue =
		| {
				integer: string;
		  }
		| {
				integerTuple: [string, string];
		  }
		| {
				eventDigest: [string, string][];
		  };
	export interface BalanceChange {
		/**
		 * The amount indicate the balance value changes, negative amount means spending coin value and
		 * positive means receiving coin value.
		 */
		amount: string;
		coinType: string;
		/** Owner of the balance change */
		owner: ObjectOwner;
	}
	export interface CoinStruct {
		balance: string;
		coinObjectId: string;
		coinType: string;
		digest: string;
		previousTransaction: string;
		version: string;
	}
	/** RPC representation of the [Committee] type. */
	export interface CommitteeInfo {
		epoch: string;
		validators: [string, string][];
	}
	export type ConsensusDeterminedVersionAssignments =
		| {
				CancelledTransactions: [string, [string, string][]][];
		  }
		| {
				CancelledTransactionsV2: [string, [[string, string], string][]][];
		  };
	export type SuiParsedData =
		| {
				dataType: "moveObject";
				fields: MoveStruct;
				hasPublicTransfer: boolean;
				type: string;
		  }
		| {
				dataType: "package";
				disassembled: {
					[key: string]: unknown;
				};
		  };
	export interface DisplayFieldsResponse {
		data?: {
			[key: string]: unknown;
		} | null;
		error?: ObjectResponseError | null;
	}
	export type DynamicFieldInfo =
		| {
				digest: string;
				name: DynamicFieldName;
				objectId: string;
				objectType: string;
				type: DynamicFieldType;
				version: string;
				bcsEncoding: "base64";
				bcsName: string;
		  }
		| {
				digest: string;
				name: DynamicFieldName;
				objectId: string;
				objectType: string;
				type: DynamicFieldType;
				version: string;
				bcsEncoding: "base58";
				bcsName: string;
		  };
	export interface DynamicFieldName {
		type: string;
		value: unknown;
	}
	export type DynamicFieldType = "DynamicField" | "DynamicObject";
	export type SuiEvent =
		| {
				/**
				 * Sequential event ID, ie (transaction seq number, event seq number). 1) Serves as a unique event ID
				 * for each fullnode 2) Also serves to sequence events for the purposes of pagination and querying. A
				 * higher id is an event seen later by that fullnode. This ID is the "cursor" for event querying.
				 */
				id: EventId;
				/** Move package where this event was emitted. */
				packageId: string;
				/** Parsed json value of the event */
				parsedJson: unknown;
				/** Sender's Sui address. */
				sender: string;
				/** UTC timestamp in milliseconds since epoch (1/1/1970) */
				timestampMs?: string | null;
				/** Move module where this event was emitted. */
				transactionModule: string;
				/** Move event type. */
				type: string;
				bcs: string;
				bcsEncoding: "base64";
		  }
		| {
				/**
				 * Sequential event ID, ie (transaction seq number, event seq number). 1) Serves as a unique event ID
				 * for each fullnode 2) Also serves to sequence events for the purposes of pagination and querying. A
				 * higher id is an event seen later by that fullnode. This ID is the "cursor" for event querying.
				 */
				id: EventId;
				/** Move package where this event was emitted. */
				packageId: string;
				/** Parsed json value of the event */
				parsedJson: unknown;
				/** Sender's Sui address. */
				sender: string;
				/** UTC timestamp in milliseconds since epoch (1/1/1970) */
				timestampMs?: string | null;
				/** Move module where this event was emitted. */
				transactionModule: string;
				/** Move event type. */
				type: string;
				bcs: string;
				bcsEncoding: "base58";
		  };
	export type SuiEventFilter =
		/** Return all events. */
		| {
				All: [];
		  } /** Return events that match any of the given filters. Only supported on event subscriptions. */
		| {
				Any: SuiEventFilter[];
		  } /** Query by sender address. */
		| {
				Sender: string;
		  } /** Return events emitted by the given transaction. */
		| {
				Transaction: string;
		  } /**
		 * Return events emitted in a specified Move module. If the event is defined in Module A but emitted in
		 * a tx with Module B, query `MoveModule` by module B returns the event. Query `MoveEventModule` by
		 * module A returns the event too.
		 */
		| {
				MoveModule: {
					/** the module name */
					module: string;
					/** the Move package ID */
					package: string;
				};
		  } /**
		 * Return events with the given Move event struct name (struct tag). For example, if the event is
		 * defined in `0xabcd::MyModule`, and named `Foo`, then the struct tag is `0xabcd::MyModule::Foo`.
		 */
		| {
				MoveEventType: string;
		  } /**
		 * Return events with the given Move module name where the event struct is defined. If the event is
		 * defined in Module A but emitted in a tx with Module B, query `MoveEventModule` by module A returns
		 * the event. Query `MoveModule` by module B returns the event too.
		 */
		| {
				MoveEventModule: {
					/** the module name */
					module: string;
					/** the Move package ID */
					package: string;
				};
		  } /** Return events emitted in [start_time, end_time] interval */
		| {
				TimeRange: {
					/** right endpoint of time interval, milliseconds since epoch, exclusive */
					endTime: string;
					/** left endpoint of time interval, milliseconds since epoch, inclusive */
					startTime: string;
				};
		  };
	/** Unique ID of a Sui Event, the ID is a combination of transaction digest and event seq number. */
	export interface EventId {
		eventSeq: string;
		txDigest: string;
	}
	export type ExecutionStatus = {
		status: "success" | "failure";
		error?: string;
	};
	/**
	 * Summary of the charges in a transaction. Storage is charged independently of computation. There are
	 * 3 parts to the storage charges: `storage_cost`: it is the charge of storage at the time the
	 * transaction is executed. The cost of storage is the number of bytes of the objects being mutated
	 * multiplied by a variable storage cost per byte `storage_rebate`: this is the amount a user gets back
	 * when manipulating an object. The `storage_rebate` is the `storage_cost` for an object minus fees.
	 * `non_refundable_storage_fee`: not all the value of the object storage cost is given back to user and
	 * there is a small fraction that is kept by the system. This value tracks that charge.
	 *
	 * When looking at a gas cost summary the amount charged to the user is
	 * `computation_cost + storage_cost - storage_rebate` and that is the amount that is deducted from the
	 * gas coins. `non_refundable_storage_fee` is collected from the objects being mutated/deleted and it
	 * is tracked by the system in storage funds.
	 *
	 * Objects deleted, including the older versions of objects mutated, have the storage field on the
	 * objects added up to a pool of "potential rebate". This rebate then is reduced by the "nonrefundable
	 * rate" such that:
	 * `potential_rebate(storage cost of deleted/mutated objects) = storage_rebate + non_refundable_storage_fee`
	 */
	export interface GasCostSummary {
		/** Cost of computation/execution */
		computationCost: string;
		/** The fee for the rebate. The portion of the storage rebate kept by the system. */
		nonRefundableStorageFee: string;
		/** Storage cost, it's the sum of all storage cost for all objects created or mutated. */
		storageCost: string;
		/**
		 * The amount of storage cost refunded to the user for all objects deleted or mutated in the
		 * transaction.
		 */
		storageRebate: string;
	}
	export interface SuiGasData {
		budget: string;
		owner: string;
		payment: SuiObjectRef[];
		price: string;
	}
	export type MoveStruct =
		| MoveValue[]
		| {
				fields: {
					[key: string]: MoveValue;
				};
				type: string;
		  }
		| {
				[key: string]: MoveValue;
		  };
	export type MoveValue =
		| number
		| boolean
		| string
		| MoveValue[]
		| string
		| {
				id: string;
		  }
		| MoveStruct
		| null
		| MoveVariant;
	export interface MoveVariant {
		fields: {
			[key: string]: MoveValue;
		};
		type: string;
		variant: string;
	}
	/**
	 * ObjectChange are derived from the object mutations in the TransactionEffect to provide richer object
	 * information.
	 */
	export type SuiObjectChange =
		/** Module published */
		| {
				digest: string;
				modules: string[];
				packageId: string;
				type: "published";
				version: string;
		  } /** Transfer objects to new address / wrap in another object */
		| {
				digest: string;
				objectId: string;
				objectType: string;
				recipient: ObjectOwner;
				sender: string;
				type: "transferred";
				version: string;
		  } /** Object mutated. */
		| {
				digest: string;
				objectId: string;
				objectType: string;
				owner: ObjectOwner;
				previousVersion: string;
				sender: string;
				type: "mutated";
				version: string;
		  } /** Delete object */
		| {
				objectId: string;
				objectType: string;
				sender: string;
				type: "deleted";
				version: string;
		  } /** Wrapped object */
		| {
				objectId: string;
				objectType: string;
				sender: string;
				type: "wrapped";
				version: string;
		  } /** New object creation */
		| {
				digest: string;
				objectId: string;
				objectType: string;
				owner: ObjectOwner;
				sender: string;
				type: "created";
				version: string;
		  };
	export interface SuiObjectData {
		/**
		 * Move object content or package content in BCS, default to be None unless
		 * SuiObjectDataOptions.showBcs is set to true
		 */
		bcs?: RawData | null;
		/**
		 * Move object content or package content, default to be None unless SuiObjectDataOptions.showContent
		 * is set to true
		 */
		content?: SuiParsedData | null;
		/** Base64 string representing the object digest */
		digest: string;
		/**
		 * The Display metadata for frontend UI rendering, default to be None unless
		 * SuiObjectDataOptions.showContent is set to true This can also be None if the struct type does not
		 * have Display defined See more details in <https://forums.sui.io/t/nft-object-display-proposal/4872>
		 */
		display?: DisplayFieldsResponse | null;
		objectId: string;
		/** The owner of this object. Default to be None unless SuiObjectDataOptions.showOwner is set to true */
		owner?: ObjectOwner | null;
		/**
		 * The digest of the transaction that created or last mutated this object. Default to be None unless
		 * SuiObjectDataOptions.showPreviousTransaction is set to true
		 */
		previousTransaction?: string | null;
		/**
		 * The amount of SUI we would rebate if this object gets deleted. This number is re-calculated each
		 * time the object is mutated based on the present storage gas price.
		 */
		storageRebate?: string | null;
		/** The type of the object. Default to be None unless SuiObjectDataOptions.showType is set to true */
		type?: string | null;
		/** Object version. */
		version: string;
	}
	export interface SuiObjectRef {
		/** Base64 string representing the object digest */
		digest: string;
		/** Hex code as string representing the object id */
		objectId: string;
		/** Object version. */
		version: string;
	}
	export type ObjectResponseError =
		| {
				code: "notExists";
				object_id: string;
		  }
		| {
				code: "dynamicFieldNotFound";
				parent_object_id: string;
		  }
		| {
				code: "deleted";
				/** Base64 string representing the object digest */
				digest: string;
				object_id: string;
				/** Object version. */
				version: string;
		  }
		| {
				code: "unknown";
		  }
		| {
				code: "displayError";
				error: string;
		  };
	export interface OwnedObjectRef {
		owner: ObjectOwner;
		reference: SuiObjectRef;
	}
	export type ObjectOwner =
		/** Object is exclusively owned by a single address, and is mutable. */
		| {
				AddressOwner: string;
		  } /**
		 * Object is exclusively owned by a single object, and is mutable. The object ID is converted to
		 * SuiAddress as SuiAddress is universal.
		 */
		| {
				ObjectOwner: string;
		  } /** Object is shared, can be used by any address, and is mutable. */
		| {
				Shared: {
					/** The version at which the object became shared */
					initial_shared_version: string;
				};
		  }
		| "Immutable" /** Object is exclusively owned by a single address and sequenced via consensus. */
		| {
				ConsensusAddressOwner: {
					owner: string;
					/**
					 * The version at which the object most recently became a consensus object. This serves the same
					 * function as `initial_shared_version`, except it may change if the object's Owner type changes.
					 */
					start_version: string;
				};
		  };
	/**
	 * `next_cursor` points to the last item in the page; Reading with `next_cursor` will start from the
	 * next item after `next_cursor` if `next_cursor` is `Some`, otherwise it will start from the first
	 * item.
	 */
	export interface PaginatedEvents {
		data: SuiEvent[];
		hasNextPage: boolean;
		nextCursor?: EventId | null;
	}
	/**
	 * `next_cursor` points to the last item in the page; Reading with `next_cursor` will start from the
	 * next item after `next_cursor` if `next_cursor` is `Some`, otherwise it will start from the first
	 * item.
	 */
	export interface PaginatedTransactionResponse {
		data: SuiTransactionBlockResponse[];
		hasNextPage: boolean;
		nextCursor?: string | null;
	}
	export type RawData =
		| {
				bcsBytes: string;
				dataType: "moveObject";
				hasPublicTransfer: boolean;
				type: string;
				version: string;
		  }
		| {
				dataType: "package";
				id: string;
				linkageTable: {
					[key: string]: UpgradeInfo;
				};
				moduleMap: {
					[key: string]: string;
				};
				typeOriginTable: TypeOrigin[];
				version: string;
		  };
	export interface SuiActiveJwk {
		epoch: string;
		jwk: SuiJWK;
		jwk_id: SuiJwkId;
	}
	/** An argument to a transaction in a programmable transaction block */
	export type SuiArgument =
		| "GasCoin" /** One of the input objects or primitive values (from `ProgrammableTransactionBlock` inputs) */
		| {
				Input: number;
		  } /** The result of another transaction (from `ProgrammableTransactionBlock` transactions) */
		| {
				Result: number;
		  } /**
		 * Like a `Result` but it accesses a nested result. Currently, the only usage of this is to access a
		 * value from a Move call with multiple return values.
		 */
		| {
				NestedResult: [number, number];
		  };
	export interface SuiAuthenticatorStateExpire {
		min_epoch: string;
	}
	export type SuiCallArg =
		| {
				type: "object";
				digest: string;
				objectId: string;
				objectType: "immOrOwnedObject";
				version: string;
		  }
		| {
				type: "object";
				initialSharedVersion: string;
				mutable: boolean;
				objectId: string;
				objectType: "sharedObject";
		  }
		| {
				type: "object";
				digest: string;
				objectId: string;
				objectType: "receiving";
				version: string;
		  }
		| {
				type: "pure";
				value: unknown;
				valueType?: string | null;
		  }
		| {
				reservation: SuiReservation;
				type: "fundsWithdrawal";
				typeArg: SuiWithdrawalTypeArg;
				withdrawFrom: SuiWithdrawFrom;
		  };
	export interface SuiChangeEpoch {
		computation_charge: string;
		epoch: string;
		epoch_start_timestamp_ms: string;
		storage_charge: string;
		storage_rebate: string;
	}
	export interface CoinMetadata {
		/** Number of decimal places the coin uses. */
		decimals: number;
		/** Description of the token */
		description: string;
		/** URL for the token logo */
		iconUrl?: string | null;
		/** Object id for the CoinMetadata object */
		id?: string | null;
		/** Name for the token */
		name: string;
		/** Symbol for the token */
		symbol: string;
	}
	export type SuiEndOfEpochTransactionKind =
		| "AuthenticatorStateCreate"
		| "RandomnessStateCreate"
		| "CoinDenyListStateCreate"
		| "StoreExecutionTimeObservations"
		| "AccumulatorRootCreate"
		| "CoinRegistryCreate"
		| "DisplayRegistryCreate"
		| "AddressAliasStateCreate"
		| "WriteAccumulatorStorageCost"
		| {
				ChangeEpoch: SuiChangeEpoch;
		  }
		| {
				AuthenticatorStateExpire: SuiAuthenticatorStateExpire;
		  }
		| {
				BridgeStateCreate: string;
		  }
		| {
				BridgeCommitteeUpdate: string;
		  };
	export interface SuiJWK {
		alg: string;
		e: string;
		kty: string;
		n: string;
	}
	export interface SuiJwkId {
		iss: string;
		kid: string;
	}
	export interface SuiMoveAbort {
		error_code?: string | null;
		function?: string | null;
		line?: number | null;
		module_id?: string | null;
	}
	export interface SuiObjectResponse {
		data?: SuiObjectData | null;
		error?: ObjectResponseError | null;
	}
	/**
	 * The transaction for calling a Move function, either an entry function or a public function (which
	 * cannot return references).
	 */
	export interface MoveCallSuiTransaction {
		/** The arguments to the function. */
		arguments?: SuiArgument[];
		/** The function to be called. */
		function: string;
		/** The specific module in the package containing the function. */
		module: string;
		/** The package containing the module and function. */
		package: string;
		/** The type arguments to the function. */
		type_arguments?: string[];
	}
	export type SuiReservation = {
		maxAmountU64: string;
	};
	/**
	 * This is the JSON-RPC type for the SUI system state object. It flattens all fields to make them
	 * top-level fields such that it as minimum dependencies to the internal data structures of the SUI
	 * system state type.
	 */
	export interface SuiSystemStateSummary {
		/** The list of active validators in the current epoch. */
		activeValidators: SuiValidatorSummary[];
		/** Map storing the number of epochs for which each validator has been below the low stake threshold. */
		atRiskValidators: [string, string][];
		/** The current epoch ID, starting from 0. */
		epoch: string;
		/** The duration of an epoch, in milliseconds. */
		epochDurationMs: string;
		/** Unix timestamp of the current epoch start */
		epochStartTimestampMs: string;
		/**
		 * ID of the object that maps from a staking pool ID to the inactive validator that has that pool as
		 * its staking pool.
		 */
		inactivePoolsId: string;
		/** Number of inactive staking pools. */
		inactivePoolsSize: string;
		/**
		 * Maximum number of active validators at any moment. We do not allow the number of validators in any
		 * epoch to go above this.
		 */
		maxValidatorCount: string;
		/** Lower-bound on the amount of stake required to become a validator. */
		minValidatorJoiningStake: string;
		/** ID of the object that contains the list of new validators that will join at the end of the epoch. */
		pendingActiveValidatorsId: string;
		/** Number of new validators that will join at the end of the epoch. */
		pendingActiveValidatorsSize: string;
		/** Removal requests from the validators. Each element is an index pointing to `active_validators`. */
		pendingRemovals: string[];
		/** The current protocol version, starting from 1. */
		protocolVersion: string;
		/** The reference gas price for the current epoch. */
		referenceGasPrice: string;
		/**
		 * Whether the system is running in a downgraded safe mode due to a non-recoverable bug. This is set
		 * whenever we failed to execute advance_epoch, and ended up executing advance_epoch_safe_mode. It can
		 * be reset once we are able to successfully execute advance_epoch.
		 */
		safeMode: boolean;
		/** Amount of computation rewards accumulated (and not yet distributed) during safe mode. */
		safeModeComputationRewards: string;
		/** Amount of non-refundable storage fee accumulated during safe mode. */
		safeModeNonRefundableStorageFee: string;
		/** Amount of storage rebates accumulated (and not yet burned) during safe mode. */
		safeModeStorageRebates: string;
		/** Amount of storage rewards accumulated (and not yet distributed) during safe mode. */
		safeModeStorageRewards: string;
		/** Balance of SUI set aside for stake subsidies that will be drawn down over time. */
		stakeSubsidyBalance: string;
		/** The amount of stake subsidy to be drawn down per epoch. This amount decays and decreases over time. */
		stakeSubsidyCurrentDistributionAmount: string;
		/**
		 * The rate at which the distribution amount decays at the end of each period. Expressed in basis
		 * points.
		 */
		stakeSubsidyDecreaseRate: number;
		/**
		 * This counter may be different from the current epoch number if in some epochs we decide to skip the
		 * subsidy.
		 */
		stakeSubsidyDistributionCounter: string;
		/** Number of distributions to occur before the distribution amount decays. */
		stakeSubsidyPeriodLength: string;
		/** The starting epoch in which stake subsidies start being paid out */
		stakeSubsidyStartEpoch: string;
		/** ID of the object that maps from staking pool's ID to the sui address of a validator. */
		stakingPoolMappingsId: string;
		/** Number of staking pool mappings. */
		stakingPoolMappingsSize: string;
		/**
		 * The non-refundable portion of the storage fund coming from storage reinvestment, non-refundable
		 * storage rebates and any leftover staking rewards.
		 */
		storageFundNonRefundableBalance: string;
		/** The storage rebates of all the objects on-chain stored in the storage fund. */
		storageFundTotalObjectStorageRebates: string;
		/** The current version of the system state data structure type. */
		systemStateVersion: string;
		/** Total amount of stake from all active validators at the beginning of the epoch. */
		totalStake: string;
		/**
		 * ID of the object that stores preactive validators, mapping their addresses to their `Validator`
		 * structs.
		 */
		validatorCandidatesId: string;
		/** Number of preactive validators. */
		validatorCandidatesSize: string;
		/**
		 * A validator can have stake below `validator_low_stake_threshold` for this many epochs before being
		 * kicked out.
		 */
		validatorLowStakeGracePeriod: string;
		/**
		 * Validators with stake amount below `validator_low_stake_threshold` are considered to have low stake
		 * and will be escorted out of the validator set after being below this threshold for more than
		 * `validator_low_stake_grace_period` number of epochs.
		 */
		validatorLowStakeThreshold: string;
		/** A map storing the records of validator reporting each other. */
		validatorReportRecords: [string, string[]][];
		/**
		 * Validators with stake below `validator_very_low_stake_threshold` will be removed immediately at
		 * epoch change, no grace period.
		 */
		validatorVeryLowStakeThreshold: string;
	}
	/** A single transaction in a programmable transaction block. */
	export type SuiTransaction =
		/** A call to either an entry or a public Move function */
		| {
				MoveCall: MoveCallSuiTransaction;
		  } /**
		 * `(Vec<forall T:key+store. T>, address)` It sends n-objects to the specified address. These objects
		 * must have store (public transfer) and either the previous owner must be an address or the object
		 * must be newly created.
		 */
		| {
				TransferObjects: [SuiArgument[], SuiArgument];
		  } /**
		 * `(&mut Coin<T>, Vec<u64>)` -> `Vec<Coin<T>>` It splits off some amounts into a new coins with those
		 * amounts
		 */
		| {
				SplitCoins: [SuiArgument, SuiArgument[]];
		  } /** `(&mut Coin<T>, Vec<Coin<T>>)` It merges n-coins into the first coin */
		| {
				MergeCoins: [SuiArgument, SuiArgument[]];
		  } /**
		 * Publishes a Move package. It takes the package bytes and a list of the package's transitive
		 * dependencies to link against on-chain.
		 */
		| {
				Publish: string[];
		  } /** Upgrades a Move package */
		| {
				Upgrade: [string[], string, SuiArgument];
		  } /**
		 * `forall T: Vec<T> -> vector<T>` Given n-values of the same type, it constructs a vector. For non
		 * objects or an empty vector, the type tag must be specified.
		 */
		| {
				MakeMoveVec: [string | null, SuiArgument[]];
		  };
	/**
	 * This is the JSON-RPC type for the SUI validator. It flattens all inner structures to top-level
	 * fields so that they are decoupled from the internal definitions.
	 */
	export interface SuiValidatorSummary {
		commissionRate: string;
		description: string;
		/** ID of the exchange rate table object. */
		exchangeRatesId: string;
		/** Number of exchange rates in the table. */
		exchangeRatesSize: string;
		gasPrice: string;
		imageUrl: string;
		name: string;
		netAddress: string;
		networkPubkeyBytes: string;
		nextEpochCommissionRate: string;
		nextEpochGasPrice: string;
		nextEpochNetAddress?: string | null;
		nextEpochNetworkPubkeyBytes?: string | null;
		nextEpochP2pAddress?: string | null;
		nextEpochPrimaryAddress?: string | null;
		nextEpochProofOfPossession?: string | null;
		nextEpochProtocolPubkeyBytes?: string | null;
		nextEpochStake: string;
		nextEpochWorkerAddress?: string | null;
		nextEpochWorkerPubkeyBytes?: string | null;
		operationCapId: string;
		p2pAddress: string;
		/** Pending pool token withdrawn during the current epoch, emptied at epoch boundaries. */
		pendingPoolTokenWithdraw: string;
		/** Pending stake amount for this epoch. */
		pendingStake: string;
		/** Pending stake withdrawn during the current epoch, emptied at epoch boundaries. */
		pendingTotalSuiWithdraw: string;
		/** Total number of pool tokens issued by the pool. */
		poolTokenBalance: string;
		primaryAddress: string;
		projectUrl: string;
		proofOfPossessionBytes: string;
		protocolPubkeyBytes: string;
		/** The epoch stake rewards will be added here at the end of each epoch. */
		rewardsPool: string;
		/** The epoch at which this pool became active. */
		stakingPoolActivationEpoch?: string | null;
		/** The epoch at which this staking pool ceased to be active. `None` = {pre-active, active}, */
		stakingPoolDeactivationEpoch?: string | null;
		/** ID of the staking pool object. */
		stakingPoolId: string;
		/** The total number of SUI tokens in this pool. */
		stakingPoolSuiBalance: string;
		suiAddress: string;
		votingPower: string;
		workerAddress: string;
		workerPubkeyBytes: string;
	}
	export type SuiWithdrawFrom =
		| "sender"
		| "sponsor"
		| { senderAllowance: { allowance: string; funder: string } };
	export type SuiWithdrawalTypeArg = {
		balance: string;
	};
	export interface SuiTransactionBlock {
		data: TransactionBlockData;
		txSignatures: string[];
	}
	export type TransactionBlockData = {
		gasData: SuiGasData;
		messageVersion: "v1";
		sender: string;
		transaction: SuiTransactionBlockKind;
	};
	export type TransactionEffects =
		/** The response from processing a transaction or a certified transaction */
		{
			/** The abort error populated if the transaction failed with an abort code. */
			abortError?: SuiMoveAbort | null;
			accumulatorEvents?: AccumulatorEvent[];
			/** ObjectRef and owner of new objects created. */
			created?: OwnedObjectRef[];
			/** Object Refs of objects now deleted (the old refs). */
			deleted?: SuiObjectRef[];
			/** The set of transaction digests this transaction depends on. */
			dependencies?: string[];
			/**
			 * The digest of the events emitted during execution, can be None if the transaction does not emit any
			 * event.
			 */
			eventsDigest?: string | null;
			/** The epoch when this transaction was executed. */
			executedEpoch: string;
			/**
			 * The updated gas object reference. Have a dedicated field for convenient access. It's also included
			 * in mutated.
			 */
			gasObject: OwnedObjectRef;
			gasUsed: GasCostSummary;
			messageVersion: "v1";
			/**
			 * The version that every modified (mutated or deleted) object had before it was modified by this
			 * transaction.
			 */
			modifiedAtVersions?: TransactionBlockEffectsModifiedAtVersions[];
			/** ObjectRef and owner of mutated objects, including gas object. */
			mutated?: OwnedObjectRef[];
			/**
			 * The object references of the shared objects used in this transaction. Empty if no shared objects
			 * were used.
			 */
			sharedObjects?: SuiObjectRef[];
			/** The status of the execution */
			status: ExecutionStatus;
			/** The transaction digest */
			transactionDigest: string;
			/**
			 * ObjectRef and owner of objects that are unwrapped in this transaction. Unwrapped objects are objects
			 * that were wrapped into other objects in the past, and just got extracted out.
			 */
			unwrapped?: OwnedObjectRef[];
			/** Object refs of objects previously wrapped in other objects but now deleted. */
			unwrappedThenDeleted?: SuiObjectRef[];
			/** Object refs of objects now wrapped in other objects. */
			wrapped?: SuiObjectRef[];
		};
	export interface TransactionBlockEffectsModifiedAtVersions {
		objectId: string;
		sequenceNumber: string;
	}
	export type SuiTransactionBlockKind =
		/** A system transaction that will update epoch information on-chain. */
		| {
				computation_charge: string;
				epoch: string;
				epoch_start_timestamp_ms: string;
				kind: "ChangeEpoch";
				storage_charge: string;
				storage_rebate: string;
		  } /** A system transaction used for initializing the initial state of the chain. */
		| {
				kind: "Genesis";
				objects: string[];
		  } /** A system transaction marking the start of a series of transactions scheduled as part of a checkpoint */
		| {
				commit_timestamp_ms: string;
				epoch: string;
				kind: "ConsensusCommitPrologue";
				round: string;
		  } /** A series of transactions where the results of one transaction can be used in future transactions */
		| {
				/** Input objects or primitive values */
				inputs: SuiCallArg[];
				kind: "ProgrammableTransaction";
				/**
				 * The transactions to be executed sequentially. A failure in any transaction will result in the
				 * failure of the entire programmable transaction block.
				 */
				transactions: SuiTransaction[];
		  } /** A transaction which updates global authenticator state */
		| {
				epoch: string;
				kind: "AuthenticatorStateUpdate";
				new_active_jwks: SuiActiveJwk[];
				round: string;
		  } /** A transaction which updates global randomness state */
		| {
				epoch: string;
				kind: "RandomnessStateUpdate";
				random_bytes: number[];
				randomness_round: string;
		  } /** The transaction which occurs only at the end of the epoch */
		| {
				kind: "EndOfEpochTransaction";
				transactions: SuiEndOfEpochTransactionKind[];
		  }
		| {
				commit_timestamp_ms: string;
				consensus_commit_digest: string;
				epoch: string;
				kind: "ConsensusCommitPrologueV2";
				round: string;
		  }
		| {
				commit_timestamp_ms: string;
				consensus_commit_digest: string;
				consensus_determined_version_assignments: ConsensusDeterminedVersionAssignments;
				epoch: string;
				kind: "ConsensusCommitPrologueV3";
				round: string;
				sub_dag_index?: string | null;
		  }
		| {
				additional_state_digest: string;
				commit_timestamp_ms: string;
				consensus_commit_digest: string;
				consensus_determined_version_assignments: ConsensusDeterminedVersionAssignments;
				epoch: string;
				kind: "ConsensusCommitPrologueV4";
				round: string;
				sub_dag_index?: string | null;
		  } /** A series of commands where the results of one command can be used in future commands */
		| {
				/** Input objects or primitive values */
				inputs: SuiCallArg[];
				kind: "ProgrammableSystemTransaction";
				/**
				 * The transactions to be executed sequentially. A failure in any transaction will result in the
				 * failure of the entire programmable transaction block.
				 */
				transactions: SuiTransaction[];
		  };
	export interface SuiTransactionBlockResponse {
		balanceChanges?: BalanceChange[] | null;
		/**
		 * The checkpoint number when this transaction was included and hence finalized. This is only returned
		 * in the read api, not in the transaction execution api.
		 */
		checkpoint?: string | null;
		confirmedLocalExecution?: boolean | null;
		digest: string;
		effects?: TransactionEffects | null;
		errors?: string[];
		events?: SuiEvent[] | null;
		objectChanges?: SuiObjectChange[] | null;
		rawEffects?: number[];
		/**
		 * BCS encoded [SenderSignedData] that includes input object references returns empty array if
		 * `show_raw_transaction` is false
		 */
		rawTransaction?: string;
		timestampMs?: string | null;
		/** Transaction input data */
		transaction?: SuiTransactionBlock | null;
	}
	export interface SuiTransactionBlockResponseOptions {
		/** Whether to show balance_changes. Default to be False */
		showBalanceChanges?: boolean;
		/** Whether to show transaction effects. Default to be False */
		showEffects?: boolean;
		/** Whether to show transaction events. Default to be False */
		showEvents?: boolean;
		/** Whether to show transaction input data. Default to be False */
		showInput?: boolean;
		/** Whether to show object_changes. Default to be False */
		showObjectChanges?: boolean;
		/** Whether to show raw transaction effects. Default to be False */
		showRawEffects?: boolean;
		/** Whether to show bcs-encoded transaction input data */
		showRawInput?: boolean;
	}
	export interface SuiTransactionBlockResponseQuery {
		/** If None, no filter will be applied */
		filter?: TransactionFilter | null;
		/** config which fields to include in the response, by default only digest is included */
		options?: SuiTransactionBlockResponseOptions | null;
	}
	export type TransactionFilter =
		/** CURRENTLY NOT SUPPORTED. Query by checkpoint. */
		| {
				Checkpoint: string;
		  } /** Query by move function. */
		| {
				MoveFunction: {
					function?: string | null;
					module?: string | null;
					package: string;
				};
		  } /** Query by input object. */
		| {
				InputObject: string;
		  } /** Query by changed object, including created, mutated and unwrapped objects. */
		| {
				ChangedObject: string;
		  } /** Query for transactions that touch this object. */
		| {
				AffectedObject: string;
		  } /** Query by sender address. */
		| {
				FromAddress: string;
		  } /** Query by recipient address. */
		| {
				ToAddress: string;
		  } /** Query by sender and recipient address. */
		| {
				FromAndToAddress: {
					from: string;
					to: string;
				};
		  } /** CURRENTLY NOT SUPPORTED. Query txs that have a given address as sender or recipient. */
		| {
				FromOrToAddress: {
					addr: string;
				};
		  } /** Query by transaction kind */
		| {
				TransactionKind: string;
		  } /** Query transactions of any given kind in the input. */
		| {
				TransactionKindIn: string[];
		  };
	/** Identifies a struct and the module it was defined in */
	export interface TypeOrigin {
		datatype_name: string;
		module_name: string;
		package: string;
	}
	/** Upgraded package info for the linkage table */
	export interface UpgradeInfo {
		/** ID of the upgraded packages */
		upgraded_id: string;
		/** Version of the upgraded package */
		upgraded_version: string;
	}
	export interface ValidatorApy {
		address: string;
		apy: number;
	}
	export interface ValidatorsApy {
		apys: ValidatorApy[];
		epoch: string;
	}
	/** Return the latest SUI system state object on-chain. */
	export interface GetLatestSuiSystemStateParams {
		signal?: AbortSignal;
	}
	/** Return list of events for a specified query criteria. */
	export interface QueryEventsParams {
		/**
		 * The event query criteria. See [Event filter](https://docs.sui.io/build/event_api#event-filters)
		 * documentation for examples.
		 */
		query: SuiEventFilter;
		/** optional paging cursor */
		cursor?: EventId | null | undefined;
		/** maximum number of items per page, default to [QUERY_MAX_RESULT_LIMIT] if not specified. */
		limit?: number | null | undefined;
		/** Result ordering. The Sui JSON-RPC client sent `descending` (newest first) when this was omitted. */
		order?: "ascending" | "descending" | null | undefined;
		signal?: AbortSignal;
	}
	/** Return list of transactions for a specified query criteria. */
	export type QueryTransactionBlocksParams = {
		/**
		 * An optional paging cursor. If provided, the query will start from the next item after the specified
		 * cursor. Default to start from the first item if not specified.
		 */
		cursor?: string | null | undefined;
		/** Maximum item returned per page, default to QUERY_MAX_RESULT_LIMIT if not specified. */
		limit?: number | null | undefined;
		/** Result ordering. The Sui JSON-RPC client sent `descending` (newest first) when this was omitted. */
		order?: "ascending" | "descending" | null | undefined;
		signal?: AbortSignal;
	} & SuiTransactionBlockResponseQuery;
}

/**
 * The JSON-RPC methods that `AftermathApi`'s three legacy helpers call.
 *
 * `@mysten/sui` 3 removed `SuiJsonRpcClient`, so supply your own object,
 * backed by a node that still serves Sui JSON-RPC, as `AftermathApi`'s
 * optional third constructor argument. Every method is optional: implement
 * only the ones the helpers you call need. A helper whose method is missing
 * throws `JsonRpcClientRequiredError`.
 */
export interface SuiJsonRpcClientLike {
	/**
	 * Calls `suix_queryEvents` and returns one page of events. Used by
	 * `Events().fetchCastEventsWithCursor` and its wrappers.
	 */
	queryEvents?(
		params: SuiJsonRpcTypes.QueryEventsParams
	): Promise<SuiJsonRpcTypes.PaginatedEvents>;
	/**
	 * Calls `suix_queryTransactionBlocks` and returns one page of transactions.
	 * Used by `Transactions().fetchTransactionsWithCursor` and its wrappers.
	 */
	queryTransactionBlocks?(
		params: SuiJsonRpcTypes.QueryTransactionBlocksParams
	): Promise<SuiJsonRpcTypes.PaginatedTransactionResponse>;
	/**
	 * Calls `suix_getLatestSuiSystemState` and returns the system state summary.
	 * Used by the deprecated `Sui().fetchSystemState`.
	 */
	getLatestSuiSystemState?(
		params?: SuiJsonRpcTypes.GetLatestSuiSystemStateParams
	): Promise<SuiJsonRpcTypes.SuiSystemStateSummary>;
}
