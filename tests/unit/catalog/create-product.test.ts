import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { CreateAttributeUseCase } from '@/modules/catalog/application/create-attribute.use-case';
import { CreateCategoryUseCase } from '@/modules/catalog/application/create-category.use-case';
import { CreateProductUseCase } from '@/modules/catalog/application/create-product.use-case';
import { CatalogError } from '@/modules/catalog/domain/errors';
import { imageInputSchema } from '@/modules/catalog/domain/validators';
import { InMemoryCatalogRepository } from '@/modules/catalog/infrastructure/in-memory-catalog.repository';
import { LocalImageStorageAdapter } from '@/modules/catalog/infrastructure/local-image-storage.adapter';

describe('CreateProductUseCase & catalog write rules', () => {
  async function setupBaseRepo() {
    const repo = new InMemoryCatalogRepository();
    const cat = await new CreateCategoryUseCase(repo).execute({
      name: 'Camisetas',
      slug: 'camisetas',
    });
    const cor = await new CreateAttributeUseCase(repo).execute({
      name: 'Cor',
      slug: 'cor',
      displayType: 'COLOR_SWATCH',
      values: [{ value: 'Azul', slug: 'azul', colorHex: '#1E40AF' }],
    });
    const tam = await new CreateAttributeUseCase(repo).execute({
      name: 'Tamanho',
      slug: 'tamanho',
      displayType: 'TEXT',
      values: [
        { value: 'P', slug: 'p' },
        { value: 'M', slug: 'm' },
      ],
    });
    return { repo, cat, azul: cor.values[0], p: tam.values[0], m: tam.values[1] };
  }

  it('cria produto variável com múltiplas variantes válidas', async () => {
    const { repo, cat, azul, p, m } = await setupBaseRepo();
    const useCase = new CreateProductUseCase(repo);

    const product = await useCase.execute({
      title: 'Camiseta Premium',
      slug: 'camiseta-premium',
      description: 'Algodão penteado',
      status: 'ACTIVE',
      categoryId: cat.id,
      variants: [
        {
          sku: 'CAM-AZU-P',
          priceCents: 9900,
          promoPriceCents: 7900,
          weightGrams: 200,
          heightCm: 4,
          widthCm: 25,
          lengthCm: 30,
          attributeValueIds: [azul.id, p.id],
        },
        {
          sku: 'CAM-AZU-M',
          priceCents: 9900,
          weightGrams: 220,
          heightCm: 4,
          widthCm: 26,
          lengthCm: 32,
          attributeValueIds: [azul.id, m.id],
        },
      ],
    });

    expect(product.variants).toHaveLength(2);
    expect(product.variants[0].combinationKey).not.toBe(product.variants[1].combinationKey);
  });

  it('rejeita combinação de atributos duplicada no mesmo produto', async () => {
    const { repo, cat, azul, p } = await setupBaseRepo();
    const useCase = new CreateProductUseCase(repo);

    await expect(
      useCase.execute({
        title: 'Camiseta Duplicada',
        slug: 'camiseta-duplicada',
        description: 'Teste',
        status: 'ACTIVE',
        categoryId: cat.id,
        variants: [
          {
            sku: 'SKU-1',
            priceCents: 5000,
            weightGrams: 200,
            heightCm: 4,
            widthCm: 20,
            lengthCm: 25,
            attributeValueIds: [azul.id, p.id],
          },
          {
            sku: 'SKU-2',
            priceCents: 5500,
            weightGrams: 200,
            heightCm: 4,
            widthCm: 20,
            lengthCm: 25,
            attributeValueIds: [p.id, azul.id],
          },
        ],
      }),
    ).rejects.toThrowError(CatalogError);
  });

  it('rejeita SKU duplicado globalmente entre produtos', async () => {
    const { repo, cat, azul, p, m } = await setupBaseRepo();
    const useCase = new CreateProductUseCase(repo);

    await useCase.execute({
      title: 'Produto A',
      slug: 'produto-a',
      description: 'Teste',
      status: 'ACTIVE',
      categoryId: cat.id,
      variants: [
        {
          sku: 'SKU-UNICO',
          priceCents: 5000,
          weightGrams: 200,
          heightCm: 4,
          widthCm: 20,
          lengthCm: 25,
          attributeValueIds: [azul.id, p.id],
        },
      ],
    });

    await expect(
      useCase.execute({
        title: 'Produto B',
        slug: 'produto-b',
        description: 'Teste',
        status: 'ACTIVE',
        categoryId: cat.id,
        variants: [
          {
            sku: 'SKU-UNICO',
            priceCents: 6000,
            weightGrams: 200,
            heightCm: 4,
            widthCm: 20,
            lengthCm: 25,
            attributeValueIds: [azul.id, m.id],
          },
        ],
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('rejeita preço promocional maior ou igual ao regular e dimensões não positivas', async () => {
    const { repo, cat, azul, p } = await setupBaseRepo();
    const useCase = new CreateProductUseCase(repo);

    await expect(
      useCase.execute({
        title: 'Promo Inválida',
        slug: 'promo-invalida',
        description: 'Teste',
        status: 'ACTIVE',
        categoryId: cat.id,
        variants: [
          {
            sku: 'SKU-PROMO',
            priceCents: 5000,
            promoPriceCents: 5000,
            weightGrams: 0,
            heightCm: 4,
            widthCm: 20,
            lengthCm: 25,
            attributeValueIds: [azul.id, p.id],
          },
        ],
      }),
    ).rejects.toThrowError(ZodError);
  });

  it('aceita URLs https e caminhos relativos em imageInputSchema e rejeita formatos inválidos', () => {
    expect(
      imageInputSchema.parse({ url: 'https://example.com/foto.png', isPrimary: true }).url,
    ).toBe('https://example.com/foto.png');
    expect(imageInputSchema.parse({ url: '/uploads/products/abc.webp' }).url).toBe(
      '/uploads/products/abc.webp',
    );
    expect(() => imageInputSchema.parse({ url: 'caminho-sem-barra.png' })).toThrowError(ZodError);
  });

  it('LocalImageStorageAdapter salva e remove apenas arquivos gerenciados em /uploads/products/', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'local-img-test-'));
    try {
      const adapter = new LocalImageStorageAdapter(tmpDir);
      const uploaded = await adapter.upload({
        fileName: 'camiseta.png',
        mimeType: 'image/png',
        bytes: new Uint8Array([1, 2, 3, 4]),
      });

      expect(uploaded.url.startsWith('/uploads/products/')).toBe(true);
      const savedName = path.basename(uploaded.url);
      await expect(fs.stat(path.join(tmpDir, savedName))).resolves.toBeDefined();

      // Ignora URL externa e ativo estático /images/
      await adapter.delete('https://example.com/a.png');
      await adapter.delete('/images/products/camiseta-azul.svg');

      // Remove arquivo gerenciado
      await adapter.delete(uploaded.url);
      await expect(fs.stat(path.join(tmpDir, savedName))).rejects.toThrow();
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
