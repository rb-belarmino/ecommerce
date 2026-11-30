import type { PackageDimensions, ShippingQuote } from '../domain/entities';
import type { ShippingProviderPort } from '../ports/shipping-provider.port';

export class MelhorEnvioAdapter implements ShippingProviderPort {
  public readonly providerName = 'MELHOR_ENVIO';

  constructor(
    private readonly token = process.env.MELHOR_ENVIO_TOKEN,
    private readonly sandbox = process.env.MELHOR_ENVIO_SANDBOX === 'true',
  ) {}

  async calculateQuotes(input: {
    originPostalCode: string;
    destinationPostalCode: string;
    pkg: PackageDimensions;
  }): Promise<ShippingQuote[]> {
    if (this.token) {
      const baseUrl = this.sandbox
        ? 'https://sandbox.melhorenvio.com.br'
        : 'https://melhorenvio.com.br';

      const res = await fetch(`${baseUrl}/api/v2/me/shipment/calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${this.token}`,
          'User-Agent': 'EcommerceVariavel (suporte@lojavariavel.com)',
        },
        body: JSON.stringify({
          from: { postal_code: input.originPostalCode },
          to: { postal_code: input.destinationPostalCode },
          package: {
            height: input.pkg.heightCm,
            width: input.pkg.widthCm,
            length: input.pkg.lengthCm,
            weight: Number((input.pkg.weightGrams / 1000).toFixed(2)),
          },
        }),
        signal: AbortSignal.timeout(4000),
      });

      if (!res.ok) {
        throw new Error(`Melhor Envio API HTTP ${res.status}`);
      }

      const items = (await res.json()) as Array<{
        id: number;
        name: string;
        price?: string;
        delivery_time?: number;
        error?: string;
      }>;

      return items
        .filter((i) => !i.error && i.price)
        .map((i) => ({
          provider: 'MELHOR_ENVIO' as const,
          serviceCode: String(i.id),
          serviceName: i.name,
          priceCents: Math.round(Number(i.price) * 100),
          deliveryDays: i.delivery_time ?? 5,
        }));
    }

    // Fallback determinístico para desenvolvimento local sem credencial paga
    const regionFactor =
      Math.abs(
        Number(input.destinationPostalCode.slice(0, 2)) -
          Number(input.originPostalCode.slice(0, 2)),
      ) * 45;
    const weightFee = Math.ceil(input.pkg.weightGrams / 500) * 250;

    return [
      {
        provider: 'MELHOR_ENVIO',
        serviceCode: 'ME_PAC',
        serviceName: 'PAC',
        priceCents: 1690 + regionFactor + weightFee,
        deliveryDays: 6,
      },
      {
        provider: 'MELHOR_ENVIO',
        serviceCode: 'ME_JADLOG',
        serviceName: 'Jadlog Package',
        priceCents: 1850 + regionFactor + weightFee,
        deliveryDays: 4,
      },
    ];
  }
}
