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
