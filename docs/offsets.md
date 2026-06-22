# Verified SECURE.BIN offsets (UCES01421)

Evidence from decrypting sample saves and diffing `UCES01421_DATA03` ↔ `UCES01421_DATA04` (178,848 bytes, Camellia ECB).

| Field | Offset | Type | Evidence |
|-------|--------|------|----------|
| Playtime (header) | `0x14` | u32 LE seconds | 152478 vs 614 matches PARAM 42:21:17 vs 00:10:13 |
| Hero name | `0xF1C8` | UTF-16LE, 32 bytes | "Kami" vs "AAA" at same offset |
| Class ID | `0xF280` | u32 LE | 18 (Tondenga) vs 3 (Taterazay) |
| Class level | `0xF294` | u32 LE | 40 vs 1 matches PARAM class line |
| Playtime (canonical) | `0xF504` | u32 LE seconds | Same values as header copy |

## Size classes

| Slots | SECURE.BIN size | Notes |
|-------|-----------------|-------|
| DATA01, DATA02 | 178,864 | P3Hash + Camellia (WASM) |
| DATA03, DATA04, DATA05 | 178,848 | Camellia only |

## Header probes (not auto-patched)

| Offset | DATA03 | DATA04 | Note |
|--------|--------|--------|------|
| `0x0C` | 413967 | 454435 | Not Invizimals-confirmed checksum |
| `0x30` | 16777216 | 16842753 | Not confirmed ownership flag |

## Encryption

Camellia-256 ECB, 32-byte ASCII key (`SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa`). Every 16-byte block is encrypted/decrypted — zero plaintext blocks still produce ciphertext.

Offsets aligned with Madwig p3save (`p3s.exe`) `data` / `data_methods` modules. Full p3s port pending Python 3.9 decompile.
