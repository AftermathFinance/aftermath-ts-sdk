import type { CommitteeInfo, SuiSystemStateSummary } from "@mysten/sui/jsonRpc";
import { AftermathApi } from "../../../general/providers/aftermathApi";
import { Helpers } from "../../../general/utils";

/**
 * Provides low-level Sui chain helpers that need the provider's transport.
 *
 * Most applications should use the high-level `Sui` facade for chain-level
 * reads. This API helper is exposed through {@link AftermathApi.Sui} and currently retains the
 * JSON-RPC-only system-state method for compatibility.
 *
 * @deprecated Removed in 7.0, with its only method, `fetchSystemState`, which
 * calls JSON-RPC that Sui fullnodes no longer serve. Use
 * `client.core.getCurrentSystemState()`. See the
 * [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
 */
export class SuiApi {
	// =========================================================================
	//  Class Members
	// =========================================================================

	// =========================================================================
	//  Constructor
	// =========================================================================

	/**
	 * Creates a helper bound to an {@link AftermathApi} provider.
	 *
	 * @param api - Provider that owns the optional JSON-RPC client.
	 */
	constructor(private readonly api: AftermathApi) {}

	// =========================================================================
	//  Inspections
	// =========================================================================

	/**
	 * @deprecated Removed in 7.0: it calls JSON-RPC
	 * `suix_getLatestSuiSystemState`, which Sui fullnodes no longer serve. Use
	 * `client.core.getCurrentSystemState()`; its result has a different shape and
	 * no validator list. For validators, read `client.ledgerService.getEpoch`
	 * with the `system_state` read mask described below. See the
	 * [7.0 migration guide](https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/migrations/v7.md).
	 *
	 * @remarks **Remaining JSON-RPC surface** — see
	 * {@link AftermathApi.jsonRpcClient}. gRPC has no `SuiSystemStateSummary`
	 * equivalent. `client.core.getCurrentSystemState()` carries no validators at
	 * all, and while `client.ledgerService.getEpoch({ readMask: { paths:
	 * ["system_state"] } })` does return them (verified: 125 active validators on
	 * mainnet, under the runtime key `validators`, not the generated
	 * `validatorSet`), its validator shape is not a superset of
	 * `SuiValidatorSummary`: keys are renamed (`address`/`p2PAddress`/
	 * `networkAddress`/`protocolPublicKey` vs `suiAddress`/`p2pAddress`/
	 * `netAddress`/`protocolPubkeyBytes`), the staking-pool fields are nested
	 * rather than flattened, numbers are `bigint` rather than decimal strings,
	 * public keys are `Uint8Array` rather than base64, and
	 * `stakingPoolDeactivationEpoch` / `validatorVeryLowStakeThreshold` are
	 * absent entirely. Remapping it would change what this method returns.
	 *
	 * Note `Sui().getSystemState()` — the public method — does not touch the
	 * fullnode; it reads the Aftermath API. Only this deprecated helper does.
	 *
	 * @throws If no `jsonRpcClient` was passed to {@link AftermathApi}, since it
	 * is optional there.
	 */
	public fetchSystemState = async (): Promise<SuiSystemStateSummary> => {
		const jsonRpcClient = this.api.requireJsonRpcClient(
			"Sui().fetchSystemState"
		);

		const systemState = await jsonRpcClient.getLatestSuiSystemState();

		const activeValidators = systemState.activeValidators.map((validator) => ({
			...validator,
			suiAddress: Helpers.addLeadingZeroesToType(validator.suiAddress),
		}));

		return {
			...systemState,
			activeValidators,
		} as SuiSystemStateSummary;
	};
}
