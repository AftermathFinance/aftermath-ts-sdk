import { Helpers } from "@test/general/fixtures/core.js";
import {
	EventsApiHelpers,
	event,
	jest,
	makeApi,
	OWNER,
	type SuiEvent,
} from "@test/general/fixtures/services.js";
import { pageSequence } from "@test/support/pagination.js";

describe("EventsApiHelpers", () => {
	it("queries JSON-RPC events with a stringified event sequence and casts the page", async () => {
		const queryEvents = jest.fn().mockResolvedValue({
			data: [{ type: "raw-event", value: 7 }],
			nextCursor: undefined,
		});
		const api = makeApi({}, {}, { queryEvents });
		const query = { MoveEventType: "0x2::module::Event" } as never;
		const cursor = { txDigest: "digest-1", eventSeq: "7" } as never;

		await expect(
			new EventsApiHelpers(api).fetchCastEventsWithCursor({
				query,
				cursor,
				limit: 5,
				eventFromEventOnChain: (raw: { type: string; value: number }) => ({
					type: raw.type,
					value: raw.value + 1,
				}),
			})
		).resolves.toEqual({
			events: [{ type: "raw-event", value: 8 }],
			nextCursor: null,
		});
		expect(queryEvents).toHaveBeenCalledWith({
			query,
			cursor: { txDigest: "digest-1", eventSeq: "7" },
			limit: 5,
		});
	});

	it("requires the optional JSON-RPC client for the legacy event query seam", async () => {
		const helper = new EventsApiHelpers(makeApi({}));

		await expect(
			helper.fetchCastEventsWithCursor({
				query: { All: true } as never,
				eventFromEventOnChain: (value: unknown) => value,
			})
		).rejects.toThrow(
			"Events().fetchCastEventsWithCursor requires a `SuiJsonRpcClient`"
		);
	});

	it("fetches events within a time window and stops at the first stale event", async () => {
		jest.spyOn(Date, "now").mockReturnValue(1_000_000);
		const fetchEventsFunc = jest.fn().mockResolvedValue({
			events: [
				event("fresh", 999_500, "tx-fresh"),
				event("stale", 998_000, "tx-stale"),
			],
			nextCursor: { txDigest: "next", eventSeq: "2" },
		});

		await expect(
			new EventsApiHelpers(makeApi({})).fetchEventsWithinTime({
				fetchEventsFunc,
				timeMs: 1000,
				limitStepSize: 9,
			})
		).resolves.toEqual([event("fresh", 999_500, "tx-fresh")]);
		expect(fetchEventsFunc).toHaveBeenCalledWith({
			cursor: undefined,
			limit: 9,
		});
	});

	it("fetches all event pages until an empty page or null cursor", async () => {
		const fetchEventsFunc = jest
			.fn()
			.mockResolvedValueOnce({
				events: [event("first", undefined, "tx-1")],
				nextCursor: { txDigest: "next", eventSeq: "1" },
			})
			.mockResolvedValueOnce({
				events: [event("second", undefined, "tx-2")],
				nextCursor: null,
			});

		await expect(
			new EventsApiHelpers(makeApi({})).fetchAllEvents({
				fetchEventsFunc,
				limitStepSize: 3,
			})
		).resolves.toEqual([
			event("first", undefined, "tx-1"),
			event("second", undefined, "tx-2"),
		]);
		expect(fetchEventsFunc).toHaveBeenNthCalledWith(1, {
			cursor: undefined,
			limit: 3,
		});
		expect(fetchEventsFunc).toHaveBeenNthCalledWith(2, {
			cursor: { txDigest: "next", eventSeq: "1" },
			limit: 3,
		});
	});

	it("stops at an HTTP-decoded final page whose null cursor became undefined", async () => {
		const finalPage = Helpers.parseJsonWithBigint(
			JSON.stringify({
				events: [event("only", undefined, "tx-only")],
				nextCursor: null,
			})
		);
		const fetchEventsFunc = jest
			.fn()
			.mockResolvedValueOnce(finalPage)
			.mockResolvedValue({
				events: [event("repeat", undefined, "tx-repeat")],
				nextCursor: null,
			});

		await expect(
			new EventsApiHelpers(makeApi({})).fetchAllEvents({ fetchEventsFunc })
		).resolves.toEqual([event("only", undefined, "tx-only")]);
		expect(fetchEventsFunc).toHaveBeenCalledTimes(1);
	});

	it("stops the time-window pager at an undefined cursor", async () => {
		jest.spyOn(Date, "now").mockReturnValue(1_000_000);
		const fetchEventsFunc = jest
			.fn()
			.mockResolvedValueOnce({
				events: [event("fresh", 999_900, "tx-fresh")],
				nextCursor: undefined,
			})
			.mockResolvedValue({
				events: [event("fresh", 999_900, "tx-repeat")],
				nextCursor: null,
			});

		await expect(
			new EventsApiHelpers(makeApi({})).fetchEventsWithinTime({
				fetchEventsFunc,
				timeMs: 1000,
			})
		).resolves.toEqual([event("fresh", 999_900, "tx-fresh")]);
		expect(fetchEventsFunc).toHaveBeenCalledTimes(1);
	});

	it("stops both pagers when the callback repeats the cursor it was given", async () => {
		const repeated = { txDigest: "same", eventSeq: "4" };
		const repeatingPages = () =>
			pageSequence([
				{
					events: [event("first", undefined, "tx-1")],
					nextCursor: repeated,
				},
				{
					events: [event("again", undefined, "tx-2")],
					nextCursor: { ...repeated },
				},
			]);
		const helper = new EventsApiHelpers(makeApi({}));

		const allEventsFunc = repeatingPages();
		await expect(
			helper.fetchAllEvents({ fetchEventsFunc: allEventsFunc })
		).resolves.toHaveLength(2);
		expect(allEventsFunc).toHaveBeenCalledTimes(2);

		const withinTimeFunc = repeatingPages();
		await expect(
			helper.fetchEventsWithinTime({
				fetchEventsFunc: withinTimeFunc,
				timeMs: 1000,
			})
		).resolves.toHaveLength(2);
		expect(withinTimeFunc).toHaveBeenCalledTimes(2);
	});

	it("returns a null cursor for a JSON-RPC page that echoes a cursor without a next page", async () => {
		const queryEvents = jest.fn().mockResolvedValue({
			data: [],
			nextCursor: { txDigest: "last", eventSeq: "9" },
			hasNextPage: false,
		});
		const api = makeApi({}, {}, { queryEvents });

		await expect(
			new EventsApiHelpers(api).fetchCastEventsWithCursor({
				query: { All: true } as never,
				eventFromEventOnChain: (value: unknown) => value,
			})
		).resolves.toEqual({ events: [], nextCursor: null });
	});

	it("keeps paging when the callback advances a reused cursor object in place", async () => {
		const makeFetcher = () => {
			const shared = { txDigest: "tx", eventSeq: "0" };
			let page = 0;
			return jest.fn().mockImplementation(() => {
				page += 1;
				if (page > 3) {
					return Promise.reject(new Error(`unexpected page request ${page}`));
				}
				shared.eventSeq = String(page);
				return Promise.resolve({
					events: [event(`e${page}`, undefined, `tx-${page}`)],
					nextCursor: page < 3 ? shared : null,
				});
			});
		};
		const helper = new EventsApiHelpers(makeApi({}));

		await expect(
			helper.fetchAllEvents({ fetchEventsFunc: makeFetcher() })
		).resolves.toHaveLength(3);
		await expect(
			helper.fetchEventsWithinTime({
				fetchEventsFunc: makeFetcher(),
				timeMs: 1000,
			})
		).resolves.toHaveLength(3);
	});

	it("compares numeric cursors from JavaScript callers by value", async () => {
		const makeFetcher = () => {
			const pages = [1, 2, null].map((nextCursor, index) => ({
				events: [event(`e${index + 1}`, undefined, `tx-${index + 1}`)],
				nextCursor: nextCursor as never,
			}));
			return pageSequence(pages);
		};
		const helper = new EventsApiHelpers(makeApi({}));

		await expect(
			helper.fetchAllEvents({ fetchEventsFunc: makeFetcher() })
		).resolves.toHaveLength(3);
		await expect(
			helper.fetchEventsWithinTime({
				fetchEventsFunc: makeFetcher(),
				timeMs: 1000,
			})
		).resolves.toHaveLength(3);

		const repeating = pageSequence(
			[7, 7].map((nextCursor) => ({
				events: [event("same", undefined, "tx-same")],
				nextCursor: nextCursor as never,
			}))
		);
		await expect(
			helper.fetchAllEvents({ fetchEventsFunc: repeating })
		).resolves.toHaveLength(2);
	});

	it("supports event type matching, exact matching, callback resolution, and transaction search", () => {
		const matching = {
			type: "0xpackage::module::WrappedEvent<0xpackage::module::Event>",
			parsedJson: { amount: "9" },
		} as unknown as SuiEvent;
		const other = {
			type: "0xpackage::module::Other",
			parsedJson: {},
		} as unknown as SuiEvent;
		const cast = (raw: SuiEvent) => ({
			type: raw.type,
			parsed: raw.parsedJson,
		});

		expect(
			EventsApiHelpers.suiEventOfTypeOrUndefined(
				matching,
				"0xpackage::module::Event"
			)
		).toBe(matching);
		expect(
			EventsApiHelpers.suiEventOfTypeOrUndefined(
				other,
				() => "0xpackage::module::Event"
			)
		).toBeUndefined();
		expect(
			EventsApiHelpers.castEventOfTypeOrUndefined(
				matching,
				"0xpackage::module::Event",
				cast,
				true
			)
		).toBeUndefined();
		expect(
			EventsApiHelpers.castEventOfTypeOrUndefined(
				matching,
				() => "0xpackage::module::WrappedEvent<0xpackage::module::Event>",
				cast,
				true
			)
		).toEqual({ type: matching.type, parsed: matching.parsedJson });
		expect(
			EventsApiHelpers.findCastEventsOrUndefined({
				events: [other, matching, matching],
				eventType: "0xpackage::module::Event",
				castFunction: cast,
			})
		).toHaveLength(2);
		expect(
			EventsApiHelpers.findCastEventOrUndefined({
				events: [other, matching],
				eventType: "0xpackage::module::Event",
				castFunction: cast,
			})
		).toEqual({ type: matching.type, parsed: matching.parsedJson });
		expect(
			EventsApiHelpers.findCastEventInTransactionOrUndefined(
				{ events: [other, matching] } as never,
				"0xpackage::module::Event",
				cast
			)
		).toEqual({ type: matching.type, parsed: matching.parsedJson });
		expect(
			EventsApiHelpers.findCastEventInTransactionsOrUndefined(
				[{ events: [other] }, { events: [matching] }] as never,
				"0xpackage::module::Event",
				cast
			)
		).toEqual({ type: matching.type, parsed: matching.parsedJson });
		expect(
			EventsApiHelpers.findCastEventInTransactionsOrUndefined(
				[{ events: [other] }] as never,
				"0xpackage::module::Event",
				cast
			)
		).toBeUndefined();
		expect(
			EventsApiHelpers.createEventType(
				"0xpackage",
				"module",
				"Event",
				"Wrapper"
			)
		).toBe("Wrapper<0xpackage::module::Event>");
		expect(
			EventsApiHelpers.createEventType("0xpackage", "module", "Event")
		).toBe("0xpackage::module::Event");
	});

	it("reports the deprecated event subscription as an explicit unsupported operation", async () => {
		await expect(
			new EventsApiHelpers(makeApi({})).fetchSubscribeToUserEvents({
				address: OWNER,
				onEvent: jest.fn(),
			})
		).rejects.toThrow("fetchSubscribeToUserEvents is not implemented");
	});

	it("caps time-window pagination at its deterministic loop limit", async () => {
		let page = 0;
		const fetchEventsFunc = jest.fn().mockImplementation(() => {
			page += 1;
			if (page > 20) {
				return Promise.reject(new Error(`unexpected page request ${page}`));
			}
			return Promise.resolve({
				events: [event("fresh", undefined, "tx-fresh")],
				nextCursor: { txDigest: "next", eventSeq: String(page) },
			});
		});

		await expect(
			new EventsApiHelpers(makeApi({})).fetchEventsWithinTime({
				fetchEventsFunc,
				timeMs: 1000,
			})
		).resolves.toHaveLength(20);
		expect(fetchEventsFunc).toHaveBeenCalledTimes(20);
	});
});
