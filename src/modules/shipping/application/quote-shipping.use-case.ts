import type { ShippingQuoteResult } from '../domain/entities';
import { ShippingError } from '../domain/errors';
import { calculatePackageDimensions } from '../domain/package-calculator';
import type { ShippingAggregator } from '../domain/shipping-aggregator';
import { quoteShippingSchema } from '../domain/validators';
import type { ShippingItemLookupPort } from '../ports/shipping-item-lookup.port';

export class QuoteShippingUseCase {
  constructor(
    private readonly aggregator: ShippingAggregator,
    private readonly itemLookup: ShippingItemLookupPort,
    private readonly originPostalCode: string,
  ) {}

  async execute(rawInput: unknown): Promise<ShippingQuoteResult> {
    const parsed = quoteShippingSchema.parse(rawInput);
    const variantIds = Array.from(new Set(parsed.items.map((i) => i.variantId)));
    const dimensionsMap = await this.itemLookup.findVariantsDimensions(variantIds);

    const shippableItems = parsed.items.map((item) => {
      const metrics = dimensionsMap[item.variantId];
      if (!metrics) {
        throw new ShippingError('NOT_FOUND', `Variante não encontrada: ${item.variantId}`);
      }
      return {
        ...metrics,
        quantity: item.quantity,
      };
    });

    const pkg = calculatePackageDimensions(shippableItems);
    const quotes = await this.aggregator.quoteAll({
      originPostalCode: this.originPostalCode,
      destinationPostalCode: parsed.postalCode,
      pkg,
    });

    return {
      destinationPostalCode: parsed.postalCode,
      quotes,
    };
  }
}
