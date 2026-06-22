# Save hash workflow (Patapon 3 EU)

Patapon 3 uses Camellia encryption on `SECURE.BIN` and an **unknown** internal hash check. The p3save desktop editor cannot recalculate the hash after edits.

## Recommended workflow

1. Edit save in p3saveedit and export **re-encrypted** `SECURE.BIN`.
2. Replace `SECURE.BIN` in your PSP/SAVEDATA slot folder (keep `PARAM.SFO` and `ICON0.PNG`).
3. In PPSSPP (or PSP with CWCheat/TempAR), enable **Disable HCheck** for EUR:

```
_C1 # Disable HCheck
_L 0xD0235CB0 0x00000018
_L 0x20235CB0 0x8E050000
_L 0xD0235FA4 0x00000018
_L 0x20235FA4 0x8E050000
```

4. Load the save in-game and **save once**.
5. Disable the cheat until you edit the file again.

## References

- [apollo-psp#14](https://github.com/bucanero/apollo-psp/issues/14) — Bucanero / Madwig discussion
- [owodzeg/libP3Hash](https://github.com/owodzeg/libP3Hash) — cipher solved; checksum not

## PARAM.SFO

The load-screen preview (`SAVEDATA_DETAIL`) updates when the game saves. p3saveedit does not write `PARAM.SFO` in v1.
