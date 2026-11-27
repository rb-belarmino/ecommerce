import { describe, expect, it } from 'vitest';
import { InMemoryCatalogRepository } from '@/modules/catalog/infrastructure/in-memory-catalog.repository';
import { CreateReviewUseCase } from '@/modules/reviews/application/create-review.use-case';
import { ListAdminReviewsUseCase } from '@/modules/reviews/application/list-admin-reviews.use-case';
import { ListProductReviewsUseCase } from '@/modules/reviews/application/list-product-reviews.use-case';
import { ModerateReviewUseCase } from '@/modules/reviews/application/moderate-review.use-case';
import { InMemoryReviewRepository } from '@/modules/reviews/infrastructure/in-memory-review.repository';
import {
  createStructuredLogEntry,
  redactSensitiveData,
} from '@/shared/infrastructure/logger';

describe('Spec 009 — Search, Reviews & Observability', () => {
  it('busca produtos ativos por título/SKU e ordena por menor e maior preço', async () => {
    const repo = new InMemoryCatalogRepository();
    const cat = await repo.createCategory({ name: 'Calçados', slug: 'calcados', isActive: true });

    await repo.createProduct({
      title: 'Tênis Runner',
      slug: 'tenis-runner',
      description: 'Leve para corrida',
      status: 'ACTIVE',
      categoryId: cat.id,
      defaultImages: [],
      variants: [
        {
          sku: 'RUN-40',
          combinationKey: '40',
          priceCents: 29900,
          weightGrams: 500,
          heightCm: 12,
          widthCm: 20,
          lengthCm: 30,
          isActive: true,
          attributeValueIds: [],
          images: [],
        },
      ],
    });

    await repo.createProduct({
      title: 'Chinelo Confort',
      slug: 'chinelo-confort',
      description: 'Ideal para descanso',
      status: 'ACTIVE',
      categoryId: cat.id,
      defaultImages: [],
      variants: [
        {
          sku: 'CHN-39',
          combinationKey: '39',
          priceCents: 5900,
          weightGrams: 300,
          heightCm: 5,
          widthCm: 15,
          lengthCm: 25,
          isActive: true,
          attributeValueIds: [],
          images: [],
        },
      ],
    });

    await repo.createProduct({
      title: 'Tênis Rascunho',
      slug: 'tenis-rascunho',
      description: 'Não publicado',
      status: 'DRAFT',
      categoryId: cat.id,
      defaultImages: [],
      variants: [
        {
          sku: 'DRAFT-1',
          combinationKey: '1',
          priceCents: 1000,
          weightGrams: 300,
          heightCm: 5,
          widthCm: 15,
          lengthCm: 25,
          isActive: true,
          attributeValueIds: [],
          images: [],
        },
      ],
    });

    const bySku = await repo.listActiveProducts({
      query: 'RUN-40',
      page: 1,
      pageSize: 10,
    });
    expect(bySku.total).toBe(1);
    expect(bySku.items[0].slug).toBe('tenis-runner');

    const asc = await repo.listActiveProducts({
      sort: 'price_asc',
      page: 1,
      pageSize: 10,
    });
    expect(asc.items.map((i) => i.slug)).toEqual(['chinelo-confort', 'tenis-runner']);

    const desc = await repo.listActiveProducts({
      sort: 'price_desc',
      page: 1,
      pageSize: 10,
    });
    expect(desc.items.map((i) => i.slug)).toEqual(['tenis-runner', 'chinelo-confort']);
  });

  it('cria avaliação, marca compra verificada, bloqueia duplicata e recalcula média na moderação', async () => {
    const reviewRepo = new InMemoryReviewRepository();
    reviewRepo.registerProductMeta('prod_1', 'Tênis Runner', 'tenis-runner');

    const productLookup = {
      async findActiveProductBySlug(slug: string) {
        return slug === 'tenis-runner' ? { id: 'prod_1', title: 'Tênis Runner' } : null;
      },
    };
    const userLookup = {
      async findUserNameById(userId: string) {
        return userId === 'u1' ? 'Carlos' : 'Ana';
      },
    };
    const verifiedPurchase = {
      async hasVerifiedPurchase(userId: string) {
        return userId === 'u1';
      },
    };

    const createReview = new CreateReviewUseCase(
      reviewRepo,
      productLookup,
      userLookup,
      verifiedPurchase,
    );
    const listReviews = new ListProductReviewsUseCase(reviewRepo, productLookup);
    const listAdmin = new ListAdminReviewsUseCase(reviewRepo);
    const moderate = new ModerateReviewUseCase(reviewRepo);

    const r1 = await createReview.execute({
      productSlug: 'tenis-runner',
      userId: 'u1',
      rawBody: { rating: 5, title: 'Ótimo', comment: 'Muito confortável para correr.' },
    });
    expect(r1.isVerifiedPurchase).toBe(true);

    const r2 = await createReview.execute({
      productSlug: 'tenis-runner',
      userId: 'u2',
      rawBody: { rating: 3, comment: 'Bom, mas forma um pouco justa.' },
    });
    expect(r2.isVerifiedPurchase).toBe(false);

    await expect(
      createReview.execute({
        productSlug: 'tenis-runner',
        userId: 'u1',
        rawBody: { rating: 4, comment: 'Tentando duplicar avaliação.' },
      }),
    ).rejects.toThrow();

    const summaryBefore = await listReviews.execute('tenis-runner');
    expect(summaryBefore.totalReviews).toBe(2);
    expect(summaryBefore.averageRating).toBe(4);

    await moderate.execute(r2.id, { isApproved: false });
    const summaryAfter = await listReviews.execute('tenis-runner');
    expect(summaryAfter.totalReviews).toBe(1);
    expect(summaryAfter.averageRating).toBe(5);

    const adminAll = await listAdmin.execute();
    expect(adminAll).toHaveLength(2);
  });

  it('redige campos sensíveis no logger estruturado', () => {
    const redacted = redactSensitiveData({
      userId: 'u1',
      password: 'my-secret-password',
      nested: {
        accessToken: 'tok_live_123',
        webhookSecret: 'sec_abc',
        orderNumber: 'ORD-1',
      },
    }) as Record<string, unknown>;

    expect(redacted.password).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).accessToken).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).webhookSecret).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).orderNumber).toBe('ORD-1');

    const entry = JSON.parse(
      createStructuredLogEntry('info', 'payment.webhook', { authorization: 'Bearer xyz' }),
    ) as { level: string; event: string; context: Record<string, unknown> };
    expect(entry.level).toBe('info');
    expect(entry.context.authorization).toBe('[REDACTED]');
  });
});
