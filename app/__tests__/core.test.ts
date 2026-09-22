import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_CONFIG } from '../config.ts';
import {
  buildPsbt,
  parsePsbt,
  renderQr,
  serializePsbt,
  signPsbt,
  verifyPsbt,
} from '../core/signer.ts';
import type { Transaction } from '../core/signer.ts';

function sampleTransaction(): Transaction {
  return {
    version: 2,
    locktime: 0,
    inputs: [
      {
        txid: 'ab'.repeat(32),
        vout: 1,
        value: 150_000,
        address: 'offline-input-1',
        scriptType: 'bech32',
      },
    ],
    outputs: [
      {
        address: 'offline-change-1',
        value: 40_000,
        scriptType: 'bech32',
      },
      {
        address: 'offline-recipient-1',
        value: 100_000,
        scriptType: 'legacy',
      },
    ],
  };
}

test('builds, signs, serializes, and verifies a PSBT', () => {
  const psbt = buildPsbt(sampleTransaction(), DEFAULT_CONFIG);
  assert.equal(psbt.signed, false);
  assert.equal(psbt.signatures.length, 0);

  const signed = signPsbt(psbt, 'airgap-signer');
  assert.equal(signed.signed, true);
  assert.equal(signed.signatures.length, 1);

  const roundTrip = parsePsbt(serializePsbt(signed));
  const report = verifyPsbt(roundTrip);
  assert.equal(report.valid, true);
  assert.equal(report.signed, true);
  assert.equal(report.fee, 10_000);
  assert.equal(report.inputCount, 1);
  assert.equal(report.outputCount, 2);
});

test('rejects invalid transaction totals and renders deterministic QR output', () => {
  const tx = sampleTransaction();
  tx.outputs[0].value = 200_000;
  assert.throws(() => buildPsbt(tx, DEFAULT_CONFIG), /output total exceeds input total/);

  const psbt = buildPsbt(sampleTransaction(), DEFAULT_CONFIG);
  const payload = serializePsbt(psbt);
  const first = renderQr(payload, 21);
  const second = renderQr(payload, 21);
  assert.equal(first, second);
  assert.equal(first.split('\n').length, 21);
});
