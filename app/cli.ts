#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';

import {
  DEFAULT_CONFIG,
  parseAddressType,
  parseNetwork,
  parsePositiveNumber,
} from './config.ts';
import type { SignerConfig } from './config.ts';
