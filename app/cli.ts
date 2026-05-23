#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';

import {
  DEFAULT_CONFIG,
  parseAddressType,
  parseNetwork,
  parsePositiveNumber,
} from './config.ts';
import type { SignerConfig } from './config.ts';
import {
  buildPsbt,
  parsePsbt,
  renderQr,
  serializePsbt,
  signPsbt,
  verifyPsbt,
} from './core/signer.ts';
import type { PsbtRecord, Transaction } from './core/signer.ts';

interface CliOptions {
  command: string;
  input?: string;
  output?: string;
  signer?: string;
  config: SignerConfig;
}

