import { jest } from "@jest/globals";

export function pageSequence<Page>(pages: readonly Page[]) {
	let served = 0;
	return jest.fn((..._inputs: unknown[]): Promise<Page> => {
		const page = pages[served];
		served += 1;
		if (served > pages.length) {
			return Promise.reject(
				new Error(
					`unexpected page request ${served}; only ${pages.length} pages were scripted`
				)
			);
		}
		return Promise.resolve(page as Page);
	});
}
