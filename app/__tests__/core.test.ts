import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_CONFIG } from '../config.ts';
import {
  buildPsbt,
  parsePsbt,
  renderQr,
  serializePsbt,
