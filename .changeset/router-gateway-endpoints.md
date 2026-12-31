---
"aftermath-ts-sdk": minor
---

`Router` now calls the new `/api/router/v1` endpoints. Method names and inputs are unchanged.

- `getTransactionForCompleteTradeRoute` and `addTransactionForCompleteTradeRoute` use `v1/transactions/swap`. The first still sends the output coin to `walletAddress` unless `customRecipient` is set.
- `addTransactionForCompleteTradeRoute` still returns the output coin as `coinOutId` and still ignores `customRecipient`.
- `searchSupportedCoins` fetches the full list and filters it locally, ignoring case. Its previous endpoint returned 404.
- The API now rejects a zero route amount, `externalFee` on exact-output routes, and an event page `limit` outside 1 to 1000.
- With `isSponsoredTx`, the API now rejects a swap that needs SUI from the gas coin, for example for an oracle fee. The gas coin belongs to the sponsor.
- `getInteractionEvents` without a `limit` asks for 256 events, the API's default, and returns `nextCursor` only when the page is full.
- `RouterCompleteTradeRoute` has an optional `feeBreakdown`.
- The `...Deprecated` transaction builders still call the unversioned endpoints.
