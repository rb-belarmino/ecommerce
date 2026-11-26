export type ShippingProviderName = 'MELHOR_ENVIO' | 'CORREIOS' | 'MOCK';

export interface ShippingQuote {
  provider: ShippingProviderName;
  serviceCode: string;
  serviceName: string;
  priceCents: number;
  deliveryDays: number;
}

export interface PackageDimensions {
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
}

export interface ShippingQuoteResult {
  destinationPostalCode: string;
  quotes: ShippingQuote[];
}
