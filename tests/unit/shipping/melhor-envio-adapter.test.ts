import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MelhorEnvioAdapter } from '@/modules/shipping/infrastructure/melhor-envio.adapter';

const samplePkg = {
  weightGrams: 500,
  heightCm: 5,
  widthCm: 20,
  lengthCm: 30,
};

describe('MelhorEnvioAdapter', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('usa sandbox.melhorenvio.com.br quando sandbox=true', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify([{ id: 1, name: 'PAC', price: '19.90', delivery_time: 5 }]),
        { status: 200 },
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = new MelhorEnvioAdapter('me-sandbox-token', true);
    const quotes = await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '03019020',
      pkg: samplePkg,
    });

    expect(quotes).toHaveLength(1);
    expect(quotes[0].priceCents).toBe(1990);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://sandbox.melhorenvio.com.br/api/v2/me/shipment/calculate',
    );
  });

  it('usa melhorenvio.com.br por padrão quando sandbox=false', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify([{ id: 2, name: 'SEDEX', price: '29.50', delivery_time: 2 }]),
        { status: 200 },
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = new MelhorEnvioAdapter('me-prod-token', false);
    const quotes = await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '03019020',
      pkg: samplePkg,
    });

    expect(quotes).toHaveLength(1);
    expect(quotes[0].priceCents).toBe(2950);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://melhorenvio.com.br/api/v2/me/shipment/calculate',
    );
  });
});
