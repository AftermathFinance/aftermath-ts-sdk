---
"aftermath-ts-sdk": patch
---

Support every single-key Sui scheme in `Multisig().getMultisigForUser`, including ML-DSA-65 with `@mysten/sui` 2.36.0 or later.

- A user or shared-custody public key is now parsed by its Sui scheme flag byte. Previously every key was read as Ed25519, so flagged ML-DSA-65, Secp256k1, Secp256r1, zkLogin and passkey keys threw.
- Pass non-Ed25519 keys with their flag, as `PublicKey.toSuiBytes()` returns them. A 32-byte raw Ed25519 key still works.
- A 33-byte key whose flag is not Ed25519, such as an unflagged Secp256k1 key, now throws. Previously its first byte was dropped and the rest was read as an Ed25519 key, which returned a custody address that the user's key could not sign for.
