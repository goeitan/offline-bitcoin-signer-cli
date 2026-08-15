export type AddressType = 'bech32' | 'legacy' | 'multisig';

export interface SignerConfig {
  addressType: AddressType;
  feeRate: number;
  network: 'mainnet' | 'testnet';
  qrWidth: number;
}

export const DEFAULT_CONFIG: SignerConfig = {
  addressType: 'bech32',
  feeRate: 2,
  network: 'mainnet',
  qrWidth: 33,
};

export function parseAddressType(value: string): AddressType {
  if (value === 'bech32' || value === 'legacy' || value === 'multisig') {
    return value;
  }
  throw new Error(`unsupported address type: ${value}`);
}

export function parseNetwork(value: string): 'mainnet' | 'testnet' {
  if (value === 'mainnet' || value === 'testnet') {
    return value;
  }
  throw new Error(`unsupported network: ${value}`);
}

export function parsePositiveNumber(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive number`);
  }
  return parsed;
}
