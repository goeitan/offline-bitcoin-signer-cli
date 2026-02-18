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

