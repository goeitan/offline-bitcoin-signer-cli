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

