import type { AftermathApi, Event } from "aftermath-ts-sdk";

declare const api: AftermathApi;
declare const event: Event;

export const pagerCallbacksAcceptEveryLastPageCursor = async () => {
	const helpers = api.Events();
	const undefinedCursor = await helpers.fetchAllEvents({
		fetchEventsFunc: () =>
			Promise.resolve({ events: [event], nextCursor: undefined }),
	});
	const nullCursor = await helpers.fetchAllEvents({
		fetchEventsFunc: () =>
			Promise.resolve({ events: [event], nextCursor: null }),
	});
	const omittedCursor = await helpers.fetchEventsWithinTime({
		fetchEventsFunc: () => Promise.resolve({ events: [event] }),
		timeMs: 1000,
	});
	const dynamicFields = await api.DynamicFields().fetchDynamicFieldsUntil({
		fetchFunc: () =>
			Promise.resolve({ dynamicFieldObjects: [1], nextCursor: undefined }),
		isComplete: () => false,
	});
	const lastCursor: string | null = dynamicFields.nextCursor;
	return { undefinedCursor, nullCursor, omittedCursor, lastCursor };
};
