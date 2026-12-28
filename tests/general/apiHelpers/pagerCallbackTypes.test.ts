import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const virtualFile = path.join(
	root,
	"tests/general/apiHelpers/exactOptionalPagerCallbacks.ts"
);
const virtualSource = `
import { EventsApiHelpers } from "../../../src/general/apiHelpers/eventsApiHelpers";
import { DynamicFieldsApiHelpers } from "../../../src/general/apiHelpers/dynamicFieldsApiHelpers";

declare const events: EventsApiHelpers;
declare const dynamicFields: DynamicFieldsApiHelpers;

void events.fetchAllEvents({
	fetchEventsFunc: async () => ({ events: [], nextCursor: undefined }),
});
void events.fetchEventsWithinTime({
	fetchEventsFunc: async () => ({ events: [], nextCursor: undefined }),
	timeMs: 1000,
});
void dynamicFields.fetchDynamicFieldsUntil({
	fetchFunc: async () => ({ dynamicFieldObjects: [], nextCursor: undefined }),
	isComplete: () => false,
});
`;

function diagnosticsUnderExactOptionalPropertyTypes(): string[] {
	const configPath = path.join(root, "tsconfig.json");
	const config = ts.readConfigFile(configPath, ts.sys.readFile);
	const { options } = ts.parseJsonConfigFileContent(
		config.config,
		ts.sys,
		root
	);
	const compilerOptions: ts.CompilerOptions = {
		...options,
		exactOptionalPropertyTypes: true,
		noEmit: true,
		skipLibCheck: true,
	};
	const host = ts.createCompilerHost(compilerOptions);
	const getSourceFile = host.getSourceFile.bind(host);
	host.getSourceFile = (fileName, languageVersion, ...rest) =>
		path.resolve(fileName) === virtualFile
			? ts.createSourceFile(fileName, virtualSource, languageVersion)
			: getSourceFile(fileName, languageVersion, ...rest);
	const fileExists = host.fileExists.bind(host);
	host.fileExists = (fileName) =>
		path.resolve(fileName) === virtualFile || fileExists(fileName);
	const program = ts.createProgram([virtualFile], compilerOptions, host);
	const sourceFile = program.getSourceFile(virtualFile);
	return program
		.getSemanticDiagnostics(sourceFile)
		.map((diagnostic) =>
			ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")
		);
}

describe("pager callback types", () => {
	it("accept an explicit undefined cursor under exactOptionalPropertyTypes", () => {
		expect(diagnosticsUnderExactOptionalPropertyTypes()).toEqual([]);
	}, 60_000);
});
