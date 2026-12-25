# Offline Bitcoin Signer Cli

An offline bitcoin signer written in TypeScript that builds, signs, and verifies PSBT records without any network access. It is a btc offline signing tool for air-gapped workflows: keys stay on the machine, and every artifact is a plain file you can inspect.

## Release Archives

[Latest release](../../releases/latest)

Tagged offline archives for Windows, macOS, and Linux.

## Pipeline Overview

The pipeline is file-in, file-out. `app/cli.ts` parses a subcommand plus `--input`, `--output`, `--signer`, and network or address-type overrides, then hands the work to `app/core/signer.ts`. Transactions are encoded as PSBT records: a JSON envelope holding the unsigned transaction, per-input and per-output metadata, and a map of partial signatures keyed by signer identifier. `buildPsbt` assembles that record from a raw transaction description, `serializePsbt` writes a canonical byte form, and `parsePsbt` validates the envelope before any key material is touched.

Signing derives keys from the configured signer material, computes sighashes over the serialized transaction, and attaches signatures only for inputs the signer owns. `verifyPsbt` re-derives each sighash and checks the attached signature against the matching public key, so a tampered record fails before broadcast. `renderQr` emits a terminal QR block for the signed payload, letting a watch-only device scan it back. Configuration defaults live in `app/config.ts`; `parseNetwork`, `parseAddressType`, and `parsePositiveNumber` reject malformed values early. No network calls, telemetry, or remote key lookups exist anywhere in the flow.

## Command-Line Usage

The CLI exposes four subcommands that map directly onto the pipeline stages: build, sign, verify, and render. Each accepts `--input` and `--output` for file paths, `--signer` to select the signing material, and configuration flags for network and address type.

```sh
node --experimental-strip-types app/cli.ts build --input tx.json --output unsigned.psbt
node --experimental-strip-types app/cli.ts sign --input unsigned.psbt --signer key.json --output signed.psbt
node --experimental-strip-types app/cli.ts verify --input signed.psbt
node --experimental-strip-types app/cli.ts render --input signed.psbt
```

This is a bitcoin transaction signer cli and an offline transaction signer cli in one binary-free script: the same entry point handles every stage, and any stage can run on a different air-gapped machine. The bitcoin signer offline github layout keeps the whole toolchain in seven tracked files, so an auditor can read the entire signing path in one sitting.

<img src="assets/offline-bitcoin-windows-5e90f5.png" width="750" alt="Offline Bitcoin Signer Cli Windows">

<details><summary>More screenshots</summary>

<img src="assets/offline-bitcoin-linux-1b61f9.jpg" width="590" alt="Offline Bitcoin Signer Cli Linux">

<img src="assets/offline-bitcoin-macos-56a530.jpg" width="730" alt="Offline Bitcoin Signer Cli macOS">

</details>

## Development

Stack: ts (ts_app_core).

Project structure:

```text
.gitignore
app/__tests__/core.test.ts
app/cli.ts
app/config.ts
app/core/signer.ts
package.json
tsconfig.json
```

Local build and test commands:

```sh
node --experimental-strip-types --check app/cli.ts
node --experimental-strip-types --test
```

The test suite in `app/__tests__/core.test.ts` covers PSBT round-trips, signature verification, and configuration parsing. Released under the MIT license; see `LICENSE` for terms.

## Sample Output

Verification prints a per-input status table and a final digest line, so you can diff two runs on different machines.

```text
$ node --experimental-strip-types app/cli.ts verify --input signed.psbt
network       testnet
inputs        2
txid          4f9c2a1be7d0c3a5b8e61234f0a9c7d5e1b2a3c4d5e6f7a8b9c0d1e2f3a4b5c6
input[0]      ok  sighash all
input[1]      ok  sighash all
signatures    2/2 verified
result        valid offline signature set
```

![Offline Bitcoin Signer Cli console log](assets/offline-bitcoin-view1-90fb9f.webp)

## Troubleshooting & FAQ

### Why does verify report a sighash mismatch?

A mismatch almost always means the transaction was rebuilt after signing, changing an input amount, a script, or an output. Re-run the build stage, then sign the fresh PSBT again. Editing the JSON envelope by hand also invalidates the canonical serialization, so always regenerate rather than patch.

### Can I sign with more than one key file?

Yes. Run the sign stage once per signer and pass the previous output as the new `--input`. Each pass appends partial signatures to the map without disturbing existing entries, and verify confirms every attached signature against its own public key.

### Why does the CLI reject my network or address type flag?

`parseNetwork` and `parseAddressType` accept only the enumerated values defined in `app/config.ts`. Unknown strings fail fast instead of silently defaulting, which prevents signing a mainnet transaction under testnet assumptions. Check the error message for the accepted set.

### Is any data sent over the network?

The tool never opens a socket. Inputs and outputs are local file paths, and the QR renderer writes to stdout only. If you need to move a signed PSBT to a broadcasting device, copy the file or scan the rendered QR block yourself.

## Known Boundaries

- This offline bitcoin signer does not broadcast transactions and holds no node connection.
- Signing material is read from local files; hardware wallets and HSM backends are out of scope.
- Only PSBT records produced by this tool are guaranteed to round-trip cleanly.
- Fee estimation, coin selection, and UTXO discovery are left to the caller.
- The QR renderer targets terminal output and is not a camera-based scanner.
