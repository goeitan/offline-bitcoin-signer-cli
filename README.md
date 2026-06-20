# Offline Bitcoin Signer Cli

A stdlib-only TypeScript command line tool for building, signing, verifying, and transferring Bitcoin transaction data on an air-gapped machine. It supports PSBT-style JSON payloads, raw transaction inspection, multisig input checks, bech32 and legacy address types, deterministic QR rendering, and signed hex or base64 output.

## Download

[Latest release](../../releases/latest)

Supports Windows, macOS, and Linux.

<img src="assets/offline-bitcoin-windows-5e90f5.png" width="750" alt="Offline Bitcoin Signer Cli Windows">

<details><summary>More screenshots</summary>

<img src="assets/offline-bitcoin-linux-1b61f9.jpg" width="590" alt="Offline Bitcoin Signer Cli Linux">

<img src="assets/offline-bitcoin-macos-56a530.jpg" width="730" alt="Offline Bitcoin Signer Cli macOS">

</details>

## Result

![Offline Bitcoin Signer Cli console log](assets/offline-bitcoin-view1-90fb9f.webp)

## Development

The repository uses a compact TypeScript application layout:

- `package.json` defines the `offline-bitcoin` binary and local scripts.
- `app/cli.ts` parses flags for `build`, `sign`, `verify`, and `qr`.
- `app/core/signer.ts` validates transactions, creates digests, signs PSBT records, and renders QR output.
- `app/config.ts` holds address-type, network, fee-rate, and QR-width defaults.
- `app/__tests__/core.test.ts` covers PSBT round trips, fee verification, invalid totals, and deterministic QR rendering.

Run the local checks with `node --experimental-strip-types --check app/cli.ts` and `node --experimental-strip-types --test`.
