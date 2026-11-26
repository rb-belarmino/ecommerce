import { describe, expect, it } from 'vitest';
import { calculatePackageDimensions } from '@/modules/shipping/domain/package-calculator';
import { ShippingAggregator } from '@/modules/shipping/domain/shipping-aggregator';
import type { ShippingProviderPort } from '@/modules/shipping/ports/shipping-provider.port';

describe('ShippingAggregator & PackageCalculator (Spec 005)', () => {
  const pkg = calculatePackageDimensions([
    { weightGrams: 200, heightCm: 4, widthCm: 20, lengthCm: 25, quantity: 1 },
  ]);

  it('consolida pacote respeitando pisos mínimos dos Correios', () => {
    expect(pkg.weightGrams).toBe(300);
    expect(pkg.heightCm).toBeGreaterThanOrEqual(2);
    expect(pkg.widthCm).toBeGreaterThanOrEqual(11);
    expect(pkg.lengthCm).toBeGreaterThanOrEqual(16);
  });

  it('deduplica serviços equivalentes pelo menor preço e tolera falha parcial de provedor', async () => {
    const melhorEnvio: ShippingProviderPort = {
      providerName: 'MELHOR_ENVIO',
      async calculateQuotes() {
        return [
          {
            provider: 'MELHOR_ENVIO',
            serviceCode: 'ME_PAC',
            serviceName: 'PAC',
            priceCents: 1690,
            deliveryDays: 6,
          },
          {
            provider: 'MELHOR_ENVIO',
            serviceCode: 'ME_JADLOG',
            serviceName: 'Jadlog Package',
            priceCents: 1850,
            deliveryDays: 4,
          },
        ];
      },
    };

    const correios: ShippingProviderPort = {
      providerName: 'CORREIOS',
      async calculateQuotes() {
        return [
          {
            provider: 'CORREIOS',
            serviceCode: '03298',
            serviceName: 'PAC',
            priceCents: 1990,
            deliveryDays: 7,
          },
          {
            provider: 'CORREIOS',
            serviceCode: '03220',
            serviceName: 'SEDEX',
            priceCents: 2690,
            deliveryDays: 2,
          },
        ];
      },
    };

    const aggregator = new ShippingAggregator([melhorEnvio, correios]);
    const quotes = await aggregator.quoteAll({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg,
    });

    expect(quotes.map((q) => q.serviceName)).toEqual(['PAC', 'Jadlog Package', 'SEDEX']);
    expect(quotes[0].provider).toBe('MELHOR_ENVIO');
    expect(quotes[0].priceCents).toBe(1690);

    // Falha parcial de um provedor não quebra o agregador
    const failingProvider: ShippingProviderPort = {
      providerName: 'MELHOR_ENVIO',
      async calculateQuotes() {
        throw new Error('Timeout');
      },
    };
    const resilient = new ShippingAggregator([failingProvider, correios]);
    const fallbackQuotes = await resilient.quoteAll({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg,
    });
    expect(fallbackQuotes).toHaveLength(2);
    expect(fallbackQuotes[0].provider).toBe('CORREIOS');
  });

  it('lança SHIPPING_UNAVAILABLE quando todos os provedores falham', async () => {
    const failing: ShippingProviderPort = {
      providerName: 'MOCK',
      async calculateQuotes() {
        throw new Error('Down');
      },
    };
    const aggregator = new ShippingAggregator([failing]);

    await expect(
      aggregator.quoteAll({
        originPostalCode: '01001000',
        destinationPostalCode: '20040020',
        pkg,
      }),
    ).rejects.toMatchObject({ code: 'SHIPPING_UNAVAILABLE' });
  });
});
