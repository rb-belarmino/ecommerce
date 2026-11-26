import type { PackageDimensions, ShippingQuote } from '../domain/entities';
import type { ShippingProviderPort } from '../ports/shipping-provider.port';

export class CorreiosAdapter implements ShippingProviderPort {
  public readonly providerName = 'CORREIOS';

  constructor(private readonly token = process.env.CORREIOS_API_TOKEN) {}

  async calculateQuotes(input: {
    originPostalCode: string;
    destinationPostalCode: string;
    pkg: PackageDimensions;
  }): Promise<ShippingQuote[]> {
    if (this.token) {
      // Integração direta com API CWS Correios quando token estiver configurado
      const res = await fetch('https://api.correios.com.br/preco/v1/nacional', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          cepOrigem: input.originPostalCode,
          cepDestino: input.destinationPostalCode,
          psObjeto: String(input.pkg.weightGrams),
          altura: String(input.pkg.heightCm),
          largura: String(input.pkg.widthCm),
          comprimento: String(input.pkg.lengthCm),
        }),
        signal: AbortSignal.timeout(4000),
      });

      if (!res.ok) {
        throw new Error(`Correios API HTTP ${res.status}`);
      }

      const data = (await res.json()) as Array<{
        coProduto: string;
        noProduto?: string;
        pcFinal?: string;
        prazoEntrega?: number;
      }>;

      return data
        .filter((d) => d.pcFinal)
        .map((d) => ({
          provider: 'CORREIOS' as const,
          serviceCode: d.coProduto,
          serviceName: d.noProduto ?? d.coProduto,
          priceCents: Math.round(Number(String(d.pcFinal).replace(',', '.')) * 100),
          deliveryDays: d.prazoEntrega ?? 5,
        }));
    }

    // Fallback determinístico para desenvolvimento local sem contrato Correios
    const regionFactor =
      Math.abs(
        Number(input.destinationPostalCode.slice(0, 2)) -
          Number(input.originPostalCode.slice(0, 2)),
      ) * 50;
    const weightFee = Math.ceil(input.pkg.weightGrams / 500) * 280;

    return [
      {
        provider: 'CORREIOS',
        serviceCode: '03298',
        serviceName: 'PAC',
        priceCents: 1890 + regionFactor + weightFee,
        deliveryDays: 7,
      },
      {
        provider: 'CORREIOS',
        serviceCode: '03220',
        serviceName: 'SEDEX',
        priceCents: 2690 + regionFactor + weightFee,
        deliveryDays: 2,
      },
    ];
  }
}
