---
"aftermath-ts-sdk": minor
---

Add `UserData().signTermsMessage`, which fetches the message that authorizes requests, has your wallet sign it, and returns the `walletAddress`, `bytes` and `signature` that authenticated requests take. `UserData().getTermsMessage` only fetches the message.

- The message names the API host, the account and what it authorizes (`account`, `gas-pool` or both), and it expires. Sign again before `expiresAtMs`.
- `signTermsMessage` checks the text against the documented message before your wallet signs it, and throws if anything differs. The text must name the host of the configured API base URL, and the message must not be issued more than three days ahead of the device's clock.
- `createTermsAndConditionsMessage` and `termsAndConditionsMessage` are deprecated. They still return the same constant, but it has no expiration time, and the API will stop accepting it.
- `getStopOrdersMessageToSign` on a perpetuals account is deprecated. The API does not accept that message.
- The `UserData` request and response types are now exported.
