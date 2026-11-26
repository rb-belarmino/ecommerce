import type { PackageDimensions, ShippingQuote } from './entities';
import { ShippingError } from './errors';
import type { ShippingProviderPort } from '../ports/shipping-provider.port';

function normalizeServiceKey(serviceName: string): string {
  return serviceName.trim().toUpperCase().replace(/\s+/g, '_');
}

export class ShippingAggregator {
  constructor(private readonly providers: ShippingProviderPort[]) {}

  async quoteAll(input: {
    originPostalCode: string;
    destinationPostalCode: string;
    pkg: PackageDimensions;
  }): Promise<ShippingQuote[]> {
    const settled = await Promise.allSettled(
      this.providers.map((provider) => provider.calculateQuotes(input)),
    );

    const rawQuotes: ShippingQuote[] = [];
    for (const res of settled) {
      if (res.status === 'fulfilled') {
        rawQuotes.push(...res.value);
      } else {
        console.warn('[ShippingAggregator] Provider failed:', res.reason);
      }
    }

    if (rawQuotes.length === 0) {
      throw new ShippingError(
        'SHIPPING_UNAVAILABLE',
        'Não foi possível calcular o frete no momento. Tente novamente em instantes.',
      );
    }

    // Deduplica serviços equivalentes mantendo o menor preço (desempate por menor prazo)
    const bestByService = new Map<string, ShippingQuote>();
    for (const quote of rawQuotes) {
      const key = normalizeServiceKey(quote.serviceName);
      const existing = bestByService.get(key);
      if (
        !existing ||
        quote.priceCents < existing.priceCents ||
        (quote.priceCents === existing.priceCents && quote.deliveryDays < existing.deliveryDays)
      ) {
        bestByService.set(key, quote);
      }
    }

    return Array.from(bestByService.values()).sort((a, b) => a.priceCents - b.priceCents);
  }
}
