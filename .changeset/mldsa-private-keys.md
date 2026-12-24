---
"aftermath-ts-sdk": patch
---

`Helpers.keypairFromPrivateKey` still rejects ML-DSA-65 private keys, but the error now says to use `MLDSA65Keypair.fromSecretKey` from `@mysten/sui/keypairs/mldsa65`, which needs `@mysten/sui` 2.36.0 or later. 6.x cannot import that module itself, because its peer range includes earlier versions. 7.x accepts these keys.

A private key that fails Bech32 decoding now throws `invalid private key`. The previous error could contain the whole key.
