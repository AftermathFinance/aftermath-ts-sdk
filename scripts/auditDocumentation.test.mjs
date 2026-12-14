import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const auditScript = fileURLToPath(
	new URL("./auditDocumentation.mjs", import.meta.url)
);

const tsconfig = {
	compilerOptions: {
		strict: true,
		target: "ES2022",
		module: "ESNext",
		moduleResolution: "Bundler",
		skipLibCheck: true,
		noEmit: true,
	},
	include: ["src"],
};

function audit(files) {
	const fixtureRoot = mkdtempSync(path.join(tmpdir(), "audit-fixture-"));
	try {
		writeFileSync(
			path.join(fixtureRoot, "tsconfig.json"),
			JSON.stringify(tsconfig)
		);
		for (const [relativeFile, contents] of Object.entries(files)) {
			const fullPath = path.join(fixtureRoot, relativeFile);
			mkdirSync(path.dirname(fullPath), { recursive: true });
			writeFileSync(fullPath, contents);
		}
		const output = execFileSync(process.execPath, [auditScript, "--json"], {
			cwd: fixtureRoot,
			encoding: "utf8",
		});
		return JSON.parse(output);
	} finally {
		rmSync(fixtureRoot, { recursive: true, force: true });
	}
}

const missingNames = (result) =>
	result.missing.map(({ kind, container, name }) =>
		[kind, container ? `${container}.${name}` : name].join(" ")
	);

test("descends into dotted namespace declarations", () => {
	const result = audit({
		"src/index.ts": `/** Outer namespace. */
export namespace Outer.Inner {
	export interface Missing {
		field: string;
	}
}
`,
	});
	assert.deepEqual(missingNames(result).sort(), [
		"field Outer.Inner.Missing.field",
		"interface Outer.Inner.Missing",
	]);
});

test("keeps a same-name static method separate from a documented instance method", () => {
	const result = audit({
		"src/index.ts": `/** Merged class. */
export class Merged {
	/** Documented instance method. */
	public run(): void {}
	public static run(): void {}
}
/** Merged namespace. */
export namespace Merged {
	/** Namespace constant. */
	export const value = 1;
}
`,
	});
	assert.deepEqual(missingNames(result), ["method Merged.run"]);
});

test("ignores private and protected statics of a namespace-merged class", () => {
	const result = audit({
		"src/index.ts": `/** Merged class. */
export class Merged {
	/** Public static. */
	public static publicStatic = 1;
	private static privateStatic = 2;
	protected static protectedStatic = 3;
	/** Reads the hidden statics. */
	public static total = () => Merged.privateStatic + Merged.protectedStatic;
}
/** Merged namespace. */
export namespace Merged {
	/** Namespace constant. */
	export const value = 1;
}
`,
	});
	assert.equal(result.missingSymbols, 0);
	assert.equal(result.requiredSymbols, 4);
});

test("terminates on a namespace that re-exports its own merged function", () => {
	const result = audit({
		"src/index.ts": `/** Self-referencing function. */
export function Self(): void {}
/** Self-referencing namespace. */
export namespace Self {
	export import Alias = Self;
}
`,
	});
	assert.equal(result.missingSymbols, 0);
});

test("requires JSDoc on a namespace merged into a vendored JSON-RPC type", () => {
	const result = audit({
		"src/index.ts": `export * from "./general/types/suiJsonRpcTypes";
`,
		"src/general/types/suiJsonRpcTypes.ts": `/** Vendored JSON-RPC types. */
export declare namespace SuiJsonRpcTypes {
	/** Vendored event id. */
	export interface EventId {
		txDigest: string;
	}
}
/** SDK-owned additions. */
export declare namespace SuiJsonRpcTypes {
	export namespace EventId {
		/** Documented member. */
		const marker: string;
	}
}
`,
	});
	assert.deepEqual(missingNames(result), ["namespace SuiJsonRpcTypes.EventId"]);
});
