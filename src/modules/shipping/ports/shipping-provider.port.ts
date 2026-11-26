import type { PackageDimensions, ShippingQuote } from '../domain/entities';

export interface ShippingProviderPort {
  readonly providerName: string;
  calculateQuotes(input: {
    originPostalCode: string;
    destinationPostalCode: string;
    pkg: PackageDimensions;
  }): Promise<ShippingQuote[]>;
}
