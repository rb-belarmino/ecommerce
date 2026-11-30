import type { PackageDimensions, ShippingQuote } from '../domain/entities';
import type { ShippingProviderPort } from '../ports/shipping-provider.port';

const TOKEN_REFRESH_MARGIN_MS = 30 * 60 * 1000; // 30 minutos antes de expiraEm (evita HTTP 429)
const FALLBACK_TOKEN_TTL_MS = 60 * 60 * 1000;

export interface CorreiosAdapterConfig {
  token?: string;
  username?: string;
  accessCode?: string;
  cartaoPostagem?: string;
  contrato?: string;
}

interface CachedCorreiosToken {
  token: string;
  expiresAtMs: number;
}

export class CorreiosAdapter implements ShippingProviderPort {
  public readonly providerName = 'CORREIOS';

  private readonly staticToken?: string;
  private readonly username?: string;
  private readonly accessCode?: string;
  private readonly cartaoPostagem?: string;
  private readonly contrato?: string;

  private cachedToken: CachedCorreiosToken | null = null;
  private inFlightTokenRequest: Promise<string> | null = null;

  constructor(config: CorreiosAdapterConfig = {}) {
    this.staticToken = config.token ?? process.env.CORREIOS_API_TOKEN;
    this.username = config.username ?? process.env.CORREIOS_USERNAME;
    this.accessCode = config.accessCode ?? process.env.CORREIOS_ACCESS_CODE;
    this.cartaoPostagem = config.cartaoPostagem ?? process.env.CORREIOS_CARTAO_POSTAGEM;
    this.contrato = config.contrato ?? process.env.CORREIOS_CONTRATO;
  }

  private async resolveToken(): Promise<string | null> {
    if (this.username && this.accessCode) {
      return this.getOrRefreshToken();
    }
    return this.staticToken || null;
  }

  private isTokenValid(cached: CachedCorreiosToken | null): cached is CachedCorreiosToken {
    if (!cached) return false;
    return Date.now() < cached.expiresAtMs - TOKEN_REFRESH_MARGIN_MS;
  }

  private async getOrRefreshToken(): Promise<string> {
    if (this.isTokenValid(this.cachedToken)) {
      return this.cachedToken.token;
    }

    if (this.inFlightTokenRequest) {
      return this.inFlightTokenRequest;
    }

    this.inFlightTokenRequest = this.fetchNewToken().finally(() => {
      this.inFlightTokenRequest = null;
    });

    return this.inFlightTokenRequest;
  }

  private async fetchNewToken(): Promise<string> {
    const credentials = Buffer.from(`${this.username}:${this.accessCode}`).toString('base64');

    let url = 'https://api.correios.com.br/token/v1/autentica';
    let body: string | undefined;

    if (this.cartaoPostagem) {
      url = 'https://api.correios.com.br/token/v1/autentica/cartaopostagem';
      body = JSON.stringify({
        numero: this.cartaoPostagem,
        ...(this.contrato ? { contrato: this.contrato } : {}),
      });
    } else if (this.contrato) {
      url = 'https://api.correios.com.br/token/v1/autentica/contrato';
      body = JSON.stringify({ numero: this.contrato });
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${credentials}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body } : {}),
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      throw new Error(`Correios Token API HTTP ${res.status}`);
    }

    const data = (await res.json()) as { token?: string; expiraEm?: string };
    if (!data.token) {
      throw new Error('Correios Token API não retornou token.');
    }

    const parsedExp = data.expiraEm ? Date.parse(data.expiraEm) : Number.NaN;
    const expiresAtMs = Number.isFinite(parsedExp)
      ? parsedExp
      : Date.now() + FALLBACK_TOKEN_TTL_MS;

    this.cachedToken = { token: data.token, expiresAtMs };
    return data.token;
  }

  async calculateQuotes(input: {
    originPostalCode: string;
    destinationPostalCode: string;
    pkg: PackageDimensions;
  }): Promise<ShippingQuote[]> {
    const token = await this.resolveToken();

    if (token) {
      // Integração direta com API CWS Correios quando credenciais ou token estiverem configurados
      const res = await fetch('https://api.correios.com.br/preco/v1/nacional', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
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
