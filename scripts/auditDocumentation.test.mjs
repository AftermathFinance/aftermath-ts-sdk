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

const vendoredFile = "src/general/types/suiJsonRpcTypes.ts";

test("exempts vendored SuiJsonRpcTypes members", () => {
	const result = audit({
		"src/index.ts": `export * from "./general/types/suiJsonRpcTypes";
`,
		[vendoredFile]: `/** Vendored JSON-RPC types. */
export declare namespace SuiJsonRpcTypes {
	export interface EventId {
		txDigest: string;
	}
}
/** SDK-owned client contract. */
export interface SuiJsonRpcClientLike {
	/** Documented method. */
	queryEvents?(): Promise<SuiJsonRpcTypes.EventId>;
}
`,
	});
	assert.equal(result.missingSymbols, 0);
});

test("still requires JSDoc on SDK-owned symbols in the vendored file", () => {
	const result = audit({
		"src/index.ts": `export * from "./general/types/suiJsonRpcTypes";
`,
		[vendoredFile]: `export declare namespace SuiJsonRpcTypes {
	export interface EventId {
		txDigest: string;
	}
}
export interface SuiJsonRpcClientLike {
	queryEvents?(): Promise<SuiJsonRpcTypes.EventId>;
}
`,
	});
	assert.deepEqual(missingNames(result).sort(), [
		"interface SuiJsonRpcClientLike",
		"method SuiJsonRpcClientLike.queryEvents",
		"namespace SuiJsonRpcTypes",
	]);
});
