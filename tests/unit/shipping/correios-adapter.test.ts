import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CorreiosAdapter } from '@/modules/shipping/infrastructure/correios.adapter';

const samplePkg = {
  weightGrams: 500,
  heightCm: 5,
  widthCm: 20,
  lengthCm: 30,
};

describe('CorreiosAdapter', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('usa fallback determinístico quando não há credenciais nem token estático', async () => {
    const adapter = new CorreiosAdapter({
      token: '',
      username: '',
      accessCode: '',
    });

    const quotes = await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg: samplePkg,
    });

    expect(quotes).toHaveLength(2);
    expect(quotes[0].provider).toBe('CORREIOS');
  });

  it('gera token via /v1/autentica com Basic Auth e reutiliza o cache enquanto válido', async () => {
    const futureExp = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'tok-123', expiraEm: futureExp }), {
          status: 201,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            { coProduto: '03220', noProduto: 'SEDEX', pcFinal: '25,50', prazoEntrega: 2 },
          ]),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            { coProduto: '03298', noProduto: 'PAC', pcFinal: '18,00', prazoEntrega: 6 },
          ]),
          { status: 200 },
        ),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = new CorreiosAdapter({
      token: '',
      username: 'meu-usuario',
      accessCode: 'codigo-123',
      cartaoPostagem: '',
      contrato: '',
    });

    const first = await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg: samplePkg,
    });
    const second = await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg: samplePkg,
    });

    expect(first[0].priceCents).toBe(2550);
    expect(second[0].priceCents).toBe(1800);
    // 1 chamada de token + 2 chamadas de preço = 3 chamadas
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.correios.com.br/token/v1/autentica');
    const authInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect((authInit.headers as Record<string, string>).Authorization).toBe(
      `Basic ${Buffer.from('meu-usuario:codigo-123').toString('base64')}`,
    );
  });

  it('usa /v1/autentica/cartaopostagem quando cartaoPostagem é informado e renova quando perto de expirar', async () => {
    const nearExp = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // dentro dos 30 min
    const farExp = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'tok-short', expiraEm: nearExp }), { status: 201 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([{ coProduto: '03220', noProduto: 'SEDEX', pcFinal: '20,00' }]),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'tok-fresh', expiraEm: farExp }), { status: 201 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([{ coProduto: '03220', noProduto: 'SEDEX', pcFinal: '21,00' }]),
          { status: 200 },
        ),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = new CorreiosAdapter({
      token: '',
      username: 'user',
      accessCode: 'pass',
      cartaoPostagem: '0077889900',
      contrato: '99123456',
    });

    await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg: samplePkg,
    });
    await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg: samplePkg,
    });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.correios.com.br/token/v1/autentica/cartaopostagem',
    );
    expect(fetchMock.mock.calls[0][1]?.body).toBe(
      JSON.stringify({ numero: '0077889900', contrato: '99123456' }),
    );
  });

  it('usa CORREIOS_API_TOKEN estático quando username/accessCode não são informados', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify([{ coProduto: '03220', noProduto: 'SEDEX', pcFinal: '30,00' }]),
        { status: 200 },
      ),
    );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = new CorreiosAdapter({
      token: 'static-bearer-token',
      username: '',
      accessCode: '',
    });

    const quotes = await adapter.calculateQuotes({
      originPostalCode: '01001000',
      destinationPostalCode: '20040020',
      pkg: samplePkg,
    });

    expect(quotes[0].priceCents).toBe(3000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const priceInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect((priceInit.headers as Record<string, string>).Authorization).toBe(
      'Bearer static-bearer-token',
    );
  });
});
