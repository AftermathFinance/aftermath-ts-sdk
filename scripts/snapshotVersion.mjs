import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const snapshotTags = new Set(["dev", "next"]);
const snapshotModes = new Set(["skip-empty", "require"]);

export const assertSnapshotArguments = ({ tag, mode }) => {
	if (!snapshotTags.has(tag)) {
		throw new Error(`Unsupported snapshot tag "${tag}".`);
	}
	if (!snapshotModes.has(mode)) {
		throw new Error(`Unsupported snapshot mode "${mode}".`);
	}
};

export const classifySnapshotVersion = ({ before, after, tag }) => {
	if (!snapshotTags.has(tag)) {
		throw new Error(`Unsupported snapshot tag "${tag}".`);
	}
	if (after === before) {
		return { publish: false, reason: "no pending changesets" };
	}
	const pattern = new RegExp(`^\\d+\\.\\d+\\.\\d+-${tag}\\.\\d{14}$`);
	if (!pattern.test(after) || after.startsWith("0.0.0-")) {
		throw new Error(
			`Snapshot version ${after} does not match <major>.<minor>.<patch>-${tag}.<datetime>.`
		);
	}
	return { publish: true, version: after };
};

const readVersion = () =>
	JSON.parse(readFileSync("package.json", "utf8")).version;

const main = () => {
	const [tag, mode = "skip-empty"] = process.argv.slice(2);
	assertSnapshotArguments({ tag, mode });
	const before = readVersion();
	const result = spawnSync(
		"bun",
		["run", "changeset", "version", "--snapshot", tag],
		{ stdio: "inherit" }
	);
	if (result.status !== 0) {
		throw new Error(`changeset version --snapshot ${tag} failed.`);
	}
	const outcome = classifySnapshotVersion({
		before,
		after: readVersion(),
		tag,
	});
	if (!outcome.publish && mode === "require") {
		throw new Error(
			`No pending changesets: refusing to publish ${before} under the ${tag} tag.`
		);
	}
	console.log(
		outcome.publish
			? `Snapshot version ${outcome.version}`
			: `Skipping ${tag} snapshot: ${outcome.reason}.`
	);
	if (process.env.GITHUB_OUTPUT) {
		appendFileSync(
			process.env.GITHUB_OUTPUT,
			`publish=${outcome.publish}\nversion=${outcome.version ?? ""}\n`
		);
	}
};

const isEntrypoint =
	process.argv[1] !== undefined &&
	import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isEntrypoint) {
	try {
		main();
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	}
}
