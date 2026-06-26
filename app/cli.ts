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

function parseArgs(argv: string[]): CliOptions {
  const config: SignerConfig = { ...DEFAULT_CONFIG };
  let command = '';
  let input: string | undefined;
  let output: string | undefined;
  let signer: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) {
      if (command.length === 0) {
        command = arg;
      }
      continue;
    }
    const next = argv[index + 1];
    if (next === undefined) {
      throw new Error(`missing value for ${arg}`);
    }
    index += 1;
    if (arg === '--input') {
      input = next;
    } else if (arg === '--output') {
      output = next;
    } else if (arg === '--signer') {
      signer = next;
    } else if (arg === '--address-type') {
      config.addressType = parseAddressType(next);
    } else if (arg === '--network') {
      config.network = parseNetwork(next);
    } else if (arg === '--fee-rate') {
      config.feeRate = parsePositiveNumber(next, 'fee rate');
    } else if (arg === '--qr-width') {
      config.qrWidth = Math.trunc(parsePositiveNumber(next, 'qr width'));
    } else {
      throw new Error(`unknown option: ${arg}`);
    }
  }
  if (command.length === 0) {
    throw new Error('command is required: build, sign, verify, or qr');
  }
  return { command, input, output, signer, config };
}

function loadTransaction(path: string): Transaction {
  const parsed = JSON.parse(readFileSync(path, 'utf8')) as Transaction;
  return parsed;
}

function loadPsbt(path: string): PsbtRecord {
  return parsePsbt(readFileSync(path, 'utf8'));
}

function emit(value: string, output?: string): void {
  if (output) {
    writeFileSync(output, `${value}\n`, 'utf8');
  } else {
    process.stdout.write(`${value}\n`);
  }
}

function run(argv: string[]): number {
  const options = parseArgs(argv);
  if (options.command === 'build') {
    if (!options.input) {
      throw new Error('build requires --input');
    }
    const psbt = buildPsbt(loadTransaction(options.input), options.config);
    emit(serializePsbt(psbt), options.output);
    return 0;
  }
  if (options.command === 'sign') {
    if (!options.input) {
      throw new Error('sign requires --input');
    }
    const signed = signPsbt(loadPsbt(options.input), options.signer ?? 'offline-signer');
    emit(serializePsbt(signed), options.output);
    return 0;
  }
  if (options.command === 'verify') {
    if (!options.input) {
      throw new Error('verify requires --input');
    }
    const report = verifyPsbt(loadPsbt(options.input));
    emit(JSON.stringify(report, null, 2), options.output);
    return report.valid ? 0 : 1;
  }
  if (options.command === 'qr') {
    if (!options.input) {
      throw new Error('qr requires --input');
    }
    const psbt = loadPsbt(options.input);
    emit(renderQr(serializePsbt(psbt), options.config.qrWidth), options.output);
    return 0;
  }
  throw new Error(`unknown command: ${options.command}`);
}

try {
  const code = run(process.argv.slice(2));
  process.exitCode = code;
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`error: ${message}\n`);
  process.exitCode = 2;
}
