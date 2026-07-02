export type AddressType = 'bech32' | 'legacy' | 'multisig';

export interface SignerConfig {
  addressType: AddressType;
  feeRate: number;
  network: 'mainnet' | 'testnet';
  qrWidth: number;
}

