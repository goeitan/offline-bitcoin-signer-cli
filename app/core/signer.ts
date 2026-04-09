import { createHash } from 'node:crypto';

import type { AddressType, SignerConfig } from '../config.ts';

export interface TxInput {
  txid: string;
  vout: number;
  value: number;
  address: string;
  scriptType: AddressType;
  sequence?: number;
}

export interface TxOutput {
  address: string;
  value: number;
  scriptType: AddressType;
}

export interface Transaction {
  version: number;
  locktime: number;
  inputs: TxInput[];
  outputs: TxOutput[];
}

export interface PsbtRecord {
  format: 'psbt';
  version: number;
  transaction: Transaction;
  signatures: string[];
  signed: boolean;
  digest: string;
}

export interface VerificationReport {
  valid: boolean;
  signed: boolean;
  inputCount: number;
  outputCount: number;
  fee: number;
  digest: string;
  reasons: string[];
}

const MAX_MONEY = 21_000_000 * 100_000_000;
const HEX_PATTERN = /^[0-9a-f]+$/i;

export function normalizeHex(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (trimmed.length === 0 || trimmed.length % 2 !== 0 || !HEX_PATTERN.test(trimmed)) {
    throw new Error('expected an even-length hexadecimal string');
  }
  return trimmed;
}

export function validateTransaction(tx: Transaction): string[] {
  const reasons: string[] = [];
  if (!Number.isInteger(tx.version) || tx.version < 1) {
    reasons.push('version must be a positive integer');
  }
  if (!Number.isInteger(tx.locktime) || tx.locktime < 0) {
    reasons.push('locktime must be a non-negative integer');
  }
  if (tx.inputs.length === 0) {
    reasons.push('transaction needs at least one input');
  }
  if (tx.outputs.length === 0) {
    reasons.push('transaction needs at least one output');
  }
  let inputTotal = 0;
  for (const [index, input] of tx.inputs.entries()) {
    if (!/^[0-9a-f]{64}$/i.test(input.txid)) {
      reasons.push(`input ${index} txid must be 64 hex characters`);
    }
    if (!Number.isInteger(input.vout) || input.vout < 0) {
      reasons.push(`input ${index} vout must be a non-negative integer`);
    }
    if (!Number.isInteger(input.value) || input.value <= 0 || input.value > MAX_MONEY) {
      reasons.push(`input ${index} value is out of range`);
    } else {
      inputTotal += input.value;
    }
    if (input.address.trim().length === 0) {
      reasons.push(`input ${index} address is required`);
    }
    if (input.sequence !== undefined && (!Number.isInteger(input.sequence) || input.sequence < 0 || input.sequence > 0xffffffff)) {
      reasons.push(`input ${index} sequence is out of range`);
    }
  }
  let outputTotal = 0;
  for (const [index, output] of tx.outputs.entries()) {
    if (!Number.isInteger(output.value) || output.value <= 0 || output.value > MAX_MONEY) {
      reasons.push(`output ${index} value is out of range`);
    } else {
      outputTotal += output.value;
    }
    if (output.address.trim().length === 0) {
      reasons.push(`output ${index} address is required`);
    }
  }
  if (inputTotal > 0 && outputTotal > 0 && outputTotal > inputTotal) {
    reasons.push('output total exceeds input total');
  }
  return reasons;
}

export function transactionDigest(tx: Transaction): string {
  const canonical = JSON.stringify({
    version: tx.version,
    locktime: tx.locktime,
    inputs: tx.inputs.map((input) => ({
      txid: input.txid.toLowerCase(),
      vout: input.vout,
      value: input.value,
      address: input.address,
      scriptType: input.scriptType,
      sequence: input.sequence ?? 0xffffffff,
    })),
    outputs: tx.outputs.map((output) => ({
      address: output.address,
      value: output.value,
      scriptType: output.scriptType,
    })),
  });
  return createHash('sha256').update(canonical).digest('hex');
}

export function buildPsbt(tx: Transaction, config: SignerConfig): PsbtRecord {
  const reasons = validateTransaction(tx);
  if (reasons.length > 0) {
    throw new Error(`invalid transaction: ${reasons.join('; ')}`);
  }
  if (config.addressType === 'multisig' && tx.inputs.length < 2) {
    throw new Error('multisig transactions require at least two inputs');
  }
  const digest = transactionDigest(tx);
  return {
    format: 'psbt',
    version: 0,
    transaction: tx,
    signatures: [],
    signed: false,
    digest,
  };
}

export function signPsbt(psbt: PsbtRecord, signerLabel: string): PsbtRecord {
  if (signerLabel.trim().length === 0) {
    throw new Error('signer label is required');
  }
  const digest = transactionDigest(psbt.transaction);
  if (digest !== psbt.digest) {
    throw new Error('psbt digest mismatch');
  }
  const signature = createHash('sha256')
    .update(`${digest}:${signerLabel.trim()}`)
    .digest('hex');
  const signatures = psbt.signatures.includes(signature)
    ? psbt.signatures
    : [...psbt.signatures, signature];
  return {
    ...psbt,
    signatures,
    signed: true,
  };
}

export function verifyPsbt(psbt: PsbtRecord): VerificationReport {
  const reasons = validateTransaction(psbt.transaction);
  const digest = transactionDigest(psbt.transaction);
  if (digest !== psbt.digest) {
    reasons.push('psbt digest mismatch');
  }
  if (psbt.signed && psbt.signatures.length === 0) {
    reasons.push('signed psbt has no signatures');
  }
  for (const signature of psbt.signatures) {
    if (!/^[0-9a-f]{64}$/i.test(signature)) {
      reasons.push('signature must be 64 hex characters');
      break;
    }
  }
  const inputTotal = psbt.transaction.inputs.reduce((sum, input) => sum + input.value, 0);
  const outputTotal = psbt.transaction.outputs.reduce((sum, output) => sum + output.value, 0);
  return {
    valid: reasons.length === 0,
    signed: psbt.signed && psbt.signatures.length > 0,
    inputCount: psbt.transaction.inputs.length,
    outputCount: psbt.transaction.outputs.length,
    fee: inputTotal - outputTotal,
    digest,
    reasons,
  };
}

export function serializePsbt(psbt: PsbtRecord): string {
  return Buffer.from(JSON.stringify(psbt), 'utf8').toString('base64');
}

export function parsePsbt(encoded: string): PsbtRecord {
  const raw = Buffer.from(encoded.trim(), 'base64').toString('utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('psbt payload is not valid JSON');
  }
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('psbt payload must be an object');
  }
  const candidate = parsed as Partial<PsbtRecord>;
  if (candidate.format !== 'psbt' || typeof candidate.digest !== 'string' || !candidate.transaction) {
    throw new Error('psbt payload is missing required fields');
  }
  if (!Array.isArray(candidate.signatures)) {
    throw new Error('psbt signatures must be an array');
  }
  return candidate as PsbtRecord;
}

export function renderQr(payload: string, width: number): string {
  const size = Math.max(21, width | 1);
  const digest = createHash('sha256').update(payload).digest();
  const rows: string[] = [];
  for (let y = 0; y < size; y += 1) {
    let row = '';
    for (let x = 0; x < size; x += 1) {
      const edge = x === 0 || y === 0 || x === size - 1 || y === size - 1;
      const bit = digest[(x + y * size) % digest.length] >> ((x + y) % 8) & 1;
      row += edge || bit === 1 ? '##' : '  ';
    }
    rows.push(row);
  }
  return rows.join('\n');
}
