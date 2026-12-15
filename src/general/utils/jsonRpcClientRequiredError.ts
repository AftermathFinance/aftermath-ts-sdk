import type { SuiJsonRpcClientLike } from "../types/suiJsonRpcTypes";

/** A method name of the optional `SuiJsonRpcClientLike` client. */
export type SuiJsonRpcClientMethod = keyof SuiJsonRpcClientLike;

/**
 * Resolves to `Method` when it is a single `SuiJsonRpcClientLike` method name
 * and to `never` when it is a union, so `AftermathApi.requireJsonRpcClient` only narrows
 * the client to a method it actually checked.
 */
export type SingleJsonRpcMethod<
	Method extends SuiJsonRpcClientMethod,
	AllMethods extends SuiJsonRpcClientMethod = Method,
> = Method extends unknown
	? [AllMethods] extends [Method]
		? Method
		: never
	: never;

const JSON_RPC_GUIDE_URL =
	"https://github.com/AftermathFinance/aftermath-ts-sdk/blob/main/docs/guides/query-sui-data.md";

/**
 * Thrown when a legacy JSON-RPC helper runs without an `AftermathApi` JSON-RPC
 * client that implements the method it needs.
 *
 * `@mysten/sui` 3 removed `SuiJsonRpcClient`, so these helpers need a
 * caller-supplied `SuiJsonRpcClientLike` passed as `AftermathApi`'s third
 * constructor argument. Check for it with `isJsonRpcClientRequiredError` or
 * `error.name === "JsonRpcClientRequiredError"`.
 */
export class JsonRpcClientRequiredError extends Error {
	/** The `SuiJsonRpcClientLike` method the helper needs, such as `queryEvents`. */
	readonly method: SuiJsonRpcClientMethod;
	/** The SDK helper that needed it, such as `Events().fetchCastEventsWithCursor`. */
	readonly caller: string;

	/**
	 * Creates the error with a one-sentence message naming the helper, the
	 * missing method, the remedy and the guide.
	 *
	 * @param caller - The SDK helper that needed the JSON-RPC method.
	 * @param method - The missing `SuiJsonRpcClientLike` method.
	 */
	constructor(caller: string, method: SuiJsonRpcClientMethod) {
		super(
			`${caller} needs a JSON-RPC client implementing \`${method}\`; pass a \`SuiJsonRpcClientLike\` as \`AftermathApi\`'s third constructor argument (see ${JSON_RPC_GUIDE_URL}).`
		);
		Object.setPrototypeOf(this, new.target.prototype);
		this.name = "JsonRpcClientRequiredError";
		this.method = method;
		this.caller = caller;
	}
}

/**
 * Narrows an unknown thrown value to `JsonRpcClientRequiredError`.
 *
 * @param error - The thrown value to inspect.
 * @returns `true` when `error` is a `JsonRpcClientRequiredError`.
 */
export function isJsonRpcClientRequiredError(
	error: unknown
): error is JsonRpcClientRequiredError {
	return error instanceof JsonRpcClientRequiredError;
}
