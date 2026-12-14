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
	amount: string;
	coinType: string;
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
			id: EventId;
			packageId: string;
			parsedJson: unknown;
			sender: string;
			timestampMs?: string | null;
			transactionModule: string;
			type: string;
			bcs: string;
			bcsEncoding: "base64";
	  }
	| {
			id: EventId;
			packageId: string;
			parsedJson: unknown;
			sender: string;
			timestampMs?: string | null;
			transactionModule: string;
			type: string;
			bcs: string;
			bcsEncoding: "base58";
	  };
export type SuiEventFilter =
	| {
			All: [];
	  }
	| {
			Any: SuiEventFilter[];
	  }
	| {
			Sender: string;
	  }
	| {
			Transaction: string;
	  }
	| {
			MoveModule: {
				module: string;
				package: string;
			};
	  }
	| {
			MoveEventType: string;
	  }
	| {
			MoveEventModule: {
				module: string;
				package: string;
			};
	  }
	| {
			TimeRange: {
				endTime: string;
				startTime: string;
			};
	  };
export interface EventId {
	eventSeq: string;
	txDigest: string;
}
export interface ExecutionStatus {
	status: "success" | "failure";
	error?: string;
}
export interface GasCostSummary {
	computationCost: string;
	nonRefundableStorageFee: string;
	storageCost: string;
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
export type SuiObjectChange =
	| {
			digest: string;
			modules: string[];
			packageId: string;
			type: "published";
			version: string;
	  }
	| {
			digest: string;
			objectId: string;
			objectType: string;
			recipient: ObjectOwner;
			sender: string;
			type: "transferred";
			version: string;
	  }
	| {
			digest: string;
			objectId: string;
			objectType: string;
			owner: ObjectOwner;
			previousVersion: string;
			sender: string;
			type: "mutated";
			version: string;
	  }
	| {
			objectId: string;
			objectType: string;
			sender: string;
			type: "deleted";
			version: string;
	  }
	| {
			objectId: string;
			objectType: string;
			sender: string;
			type: "wrapped";
			version: string;
	  }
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
	bcs?: RawData | null;
	content?: SuiParsedData | null;
	digest: string;
	display?: DisplayFieldsResponse | null;
	objectId: string;
	owner?: ObjectOwner | null;
	previousTransaction?: string | null;
	storageRebate?: string | null;
	type?: string | null;
	version: string;
}
export interface SuiObjectRef {
	digest: string;
	objectId: string;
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
			digest: string;
			object_id: string;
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
	| {
			AddressOwner: string;
	  }
	| {
			ObjectOwner: string;
	  }
	| {
			Shared: {
				initial_shared_version: string;
			};
	  }
	| "Immutable"
	| {
			ConsensusAddressOwner: {
				owner: string;
				start_version: string;
			};
	  };
export interface PaginatedEvents {
	data: SuiEvent[];
	hasNextPage: boolean;
	nextCursor?: EventId | null;
}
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
export type SuiArgument =
	| "GasCoin"
	| {
			Input: number;
	  }
	| {
			Result: number;
	  }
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
	decimals: number;
	description: string;
	iconUrl?: string | null;
	id?: string | null;
	name: string;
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
export interface MoveCallSuiTransaction {
	arguments?: SuiArgument[];
	function: string;
	module: string;
	package: string;
	type_arguments?: string[];
}
export interface SuiReservation {
	maxAmountU64: string;
}
export interface SuiSystemStateSummary {
	activeValidators: SuiValidatorSummary[];
	atRiskValidators: [string, string][];
	epoch: string;
	epochDurationMs: string;
	epochStartTimestampMs: string;
	inactivePoolsId: string;
	inactivePoolsSize: string;
	maxValidatorCount: string;
	minValidatorJoiningStake: string;
	pendingActiveValidatorsId: string;
	pendingActiveValidatorsSize: string;
	pendingRemovals: string[];
	protocolVersion: string;
	referenceGasPrice: string;
	safeMode: boolean;
	safeModeComputationRewards: string;
	safeModeNonRefundableStorageFee: string;
	safeModeStorageRebates: string;
	safeModeStorageRewards: string;
	stakeSubsidyBalance: string;
	stakeSubsidyCurrentDistributionAmount: string;
	stakeSubsidyDecreaseRate: number;
	stakeSubsidyDistributionCounter: string;
	stakeSubsidyPeriodLength: string;
	stakeSubsidyStartEpoch: string;
	stakingPoolMappingsId: string;
	stakingPoolMappingsSize: string;
	storageFundNonRefundableBalance: string;
	storageFundTotalObjectStorageRebates: string;
	systemStateVersion: string;
	totalStake: string;
	validatorCandidatesId: string;
	validatorCandidatesSize: string;
	validatorLowStakeGracePeriod: string;
	validatorLowStakeThreshold: string;
	validatorReportRecords: [string, string[]][];
	validatorVeryLowStakeThreshold: string;
}
export type SuiTransaction =
	| {
			MoveCall: MoveCallSuiTransaction;
	  }
	| {
			TransferObjects: [SuiArgument[], SuiArgument];
	  }
	| {
			SplitCoins: [SuiArgument, SuiArgument[]];
	  }
	| {
			MergeCoins: [SuiArgument, SuiArgument[]];
	  }
	| {
			Publish: string[];
	  }
	| {
			Upgrade: [string[], string, SuiArgument];
	  }
	| {
			MakeMoveVec: [string | null, SuiArgument[]];
	  };
export interface SuiValidatorSummary {
	commissionRate: string;
	description: string;
	exchangeRatesId: string;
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
	pendingPoolTokenWithdraw: string;
	pendingStake: string;
	pendingTotalSuiWithdraw: string;
	poolTokenBalance: string;
	primaryAddress: string;
	projectUrl: string;
	proofOfPossessionBytes: string;
	protocolPubkeyBytes: string;
	rewardsPool: string;
	stakingPoolActivationEpoch?: string | null;
	stakingPoolDeactivationEpoch?: string | null;
	stakingPoolId: string;
	stakingPoolSuiBalance: string;
	suiAddress: string;
	votingPower: string;
	workerAddress: string;
	workerPubkeyBytes: string;
}
export type SuiWithdrawFrom = "sender" | "sponsor";
export interface SuiWithdrawalTypeArg {
	balance: string;
}
export interface SuiTransactionBlock {
	data: TransactionBlockData;
	txSignatures: string[];
}
export interface TransactionBlockData {
	gasData: SuiGasData;
	messageVersion: "v1";
	sender: string;
	transaction: SuiTransactionBlockKind;
}
export interface TransactionEffects {
	abortError?: SuiMoveAbort | null;
	accumulatorEvents?: AccumulatorEvent[];
	created?: OwnedObjectRef[];
	deleted?: SuiObjectRef[];
	dependencies?: string[];
	eventsDigest?: string | null;
	executedEpoch: string;
	gasObject: OwnedObjectRef;
	gasUsed: GasCostSummary;
	messageVersion: "v1";
	modifiedAtVersions?: TransactionBlockEffectsModifiedAtVersions[];
	mutated?: OwnedObjectRef[];
	sharedObjects?: SuiObjectRef[];
	status: ExecutionStatus;
	transactionDigest: string;
	unwrapped?: OwnedObjectRef[];
	unwrappedThenDeleted?: SuiObjectRef[];
	wrapped?: SuiObjectRef[];
}
export interface TransactionBlockEffectsModifiedAtVersions {
	objectId: string;
	sequenceNumber: string;
}
export type SuiTransactionBlockKind =
	| {
			computation_charge: string;
			epoch: string;
			epoch_start_timestamp_ms: string;
			kind: "ChangeEpoch";
			storage_charge: string;
			storage_rebate: string;
	  }
	| {
			kind: "Genesis";
			objects: string[];
	  }
	| {
			commit_timestamp_ms: string;
			epoch: string;
			kind: "ConsensusCommitPrologue";
			round: string;
	  }
	| {
			inputs: SuiCallArg[];
			kind: "ProgrammableTransaction";
			transactions: SuiTransaction[];
	  }
	| {
			epoch: string;
			kind: "AuthenticatorStateUpdate";
			new_active_jwks: SuiActiveJwk[];
			round: string;
	  }
	| {
			epoch: string;
			kind: "RandomnessStateUpdate";
			random_bytes: number[];
			randomness_round: string;
	  }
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
	  }
	| {
			inputs: SuiCallArg[];
			kind: "ProgrammableSystemTransaction";
			transactions: SuiTransaction[];
	  };
export interface SuiTransactionBlockResponse {
	balanceChanges?: BalanceChange[] | null;
	checkpoint?: string | null;
	confirmedLocalExecution?: boolean | null;
	digest: string;
	effects?: TransactionEffects | null;
	errors?: string[];
	events?: SuiEvent[] | null;
	objectChanges?: SuiObjectChange[] | null;
	rawEffects?: number[];
	rawTransaction?: string;
	timestampMs?: string | null;
	transaction?: SuiTransactionBlock | null;
}
export interface SuiTransactionBlockResponseOptions {
	showBalanceChanges?: boolean;
	showEffects?: boolean;
	showEvents?: boolean;
	showInput?: boolean;
	showObjectChanges?: boolean;
	showRawEffects?: boolean;
	showRawInput?: boolean;
}
export interface SuiTransactionBlockResponseQuery {
	filter?: TransactionFilter | null;
	options?: SuiTransactionBlockResponseOptions | null;
}
export type TransactionFilter =
	| {
			Checkpoint: string;
	  }
	| {
			MoveFunction: {
				function?: string | null;
				module?: string | null;
				package: string;
			};
	  }
	| {
			InputObject: string;
	  }
	| {
			ChangedObject: string;
	  }
	| {
			AffectedObject: string;
	  }
	| {
			FromAddress: string;
	  }
	| {
			ToAddress: string;
	  }
	| {
			FromAndToAddress: {
				from: string;
				to: string;
			};
	  }
	| {
			FromOrToAddress: {
				addr: string;
			};
	  }
	| {
			TransactionKind: string;
	  }
	| {
			TransactionKindIn: string[];
	  };
export interface TypeOrigin {
	datatype_name: string;
	module_name: string;
	package: string;
}
export interface UpgradeInfo {
	upgraded_id: string;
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
export interface QueryEventsParams {
	query: SuiEventFilter;
	cursor?: EventId | null | undefined;
	limit?: number | null | undefined;
	order?: "ascending" | "descending" | null | undefined;
	signal?: AbortSignal;
}
export type QueryTransactionBlocksParams = {
	cursor?: string | null | undefined;
	limit?: number | null | undefined;
	order?: "ascending" | "descending" | null | undefined;
	signal?: AbortSignal;
} & SuiTransactionBlockResponseQuery;
export interface GetLatestSuiSystemStateParams {
	signal?: AbortSignal;
}
/**
 * The JSON-RPC methods that `AftermathApi`'s three legacy helpers call.
 *
 * `@mysten/sui` 3 removed `SuiJsonRpcClient`, so supply your own object with
 * these methods, backed by a node that still serves Sui JSON-RPC, as
 * `AftermathApi`'s optional third constructor argument.
 */
export interface SuiJsonRpcClientLike {
	/** Calls `suix_queryEvents` and returns one page of events. */
	queryEvents(params: QueryEventsParams): Promise<PaginatedEvents>;
	/** Calls `suix_queryTransactionBlocks` and returns one page of transactions. */
	queryTransactionBlocks(
		params: QueryTransactionBlocksParams
	): Promise<PaginatedTransactionResponse>;
	/** Calls `suix_getLatestSuiSystemState` and returns the system state summary. */
	getLatestSuiSystemState(
		params?: GetLatestSuiSystemStateParams
	): Promise<SuiSystemStateSummary>;
}
