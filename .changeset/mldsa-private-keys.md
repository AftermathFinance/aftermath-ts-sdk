---
"aftermath-ts-sdk": patch
---

`Helpers.keypairFromPrivateKey` accepts ML-DSA-65 private keys and returns an `MLDSA65Keypair`. Previously they threw `unsupported scheme`.

A private key that fails Bech32 decoding now throws `invalid private key`. The previous error could contain the whole key.
