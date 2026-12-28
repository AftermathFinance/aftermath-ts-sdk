import assert from "node:assert/strict";
import { test } from "node:test";
import {
	assertSnapshotArguments,
	classifySnapshotVersion,
} from "./snapshotVersion.mjs";

const versionMismatch = /does not match/;
const unsupportedTag = /Unsupported snapshot tag/;
const unsupportedMode = /Unsupported snapshot mode/;

test("publishes the calculated next major as a dev snapshot", () => {
	assert.deepEqual(
		classifySnapshotVersion({
			before: "6.7.0",
			after: "7.0.0-dev.20261215120000",
			tag: "dev",
		}),
		{ publish: true, version: "7.0.0-dev.20261215120000" }
	);
});

test("publishes a next prerelease under the next tag", () => {
	assert.deepEqual(
		classifySnapshotVersion({
			before: "6.7.0",
			after: "7.0.0-next.20261215120000",
			tag: "next",
		}),
		{ publish: true, version: "7.0.0-next.20261215120000" }
	);
});

test("skips when changesets left the stable version unchanged", () => {
	assert.deepEqual(
		classifySnapshotVersion({ before: "7.0.0", after: "7.0.0", tag: "dev" }),
		{ publish: false, reason: "no pending changesets" }
	);
});

test("rejects a version that is not a tagged datetime snapshot", () => {
	assert.throws(
		() =>
			classifySnapshotVersion({
				before: "6.7.0",
				after: "7.0.0",
				tag: "dev",
			}),
		versionMismatch
	);
	assert.throws(
		() =>
			classifySnapshotVersion({
				before: "6.7.0",
				after: "0.0.0-next.20261215120000",
				tag: "next",
			}),
		versionMismatch
	);
	assert.throws(
		() =>
			classifySnapshotVersion({ before: "1.0.0", after: "1.0.1", tag: "x" }),
		unsupportedTag
	);
});

test("rejects an unknown tag or mode before running changeset version", () => {
	assert.doesNotThrow(() =>
		assertSnapshotArguments({ tag: "next", mode: "require" })
	);
	assert.throws(
		() => assertSnapshotArguments({ tag: undefined, mode: "skip-empty" }),
		unsupportedTag
	);
	assert.throws(
		() => assertSnapshotArguments({ tag: "latest", mode: "skip-empty" }),
		unsupportedTag
	);
	assert.throws(
		() => assertSnapshotArguments({ tag: "dev", mode: "force" }),
		unsupportedMode
	);
});
