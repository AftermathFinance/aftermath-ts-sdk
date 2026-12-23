---
"aftermath-ts-sdk": patch
---

`Helpers.keypairFromPrivateKey` accepts ML-DSA-65 private keys and returns an `MLDSA65Keypair`. Previously they threw `unsupported scheme`.
