import { describe, expect, it } from 'vitest';
import { GetAdminDashboardUseCase } from '@/modules/admin/application/get-admin-dashboard.use-case';
import { adminOrderTransitionSchema } from '@/modules/admin/domain/validators';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { InMemoryAdminDashboardAdapter } from '@/modules/admin/infrastructure/in-memory-admin-dashboard.adapter';
import { GetAdminProductUseCase } from '@/modules/catalog/application/get-admin-product.use-case';
import { ListAdminProductsUseCase } from '@/modules/catalog/application/list-admin-products.use-case';
import { UpdateProductUseCase } from '@/modules/catalog/application/update-product.use-case';
import { InMemoryCatalogRepository } from '@/modules/catalog/infrastructure/in-memory-catalog.repository';
import { InMemoryCouponRepository } from '@/modules/coupons/infrastructure/in-memory-coupon.repository';
import { CustomerError } from '@/modules/customers/domain/errors';
import { ListAdminOrdersUseCase } from '@/modules/orders/application/list-admin-orders.use-case';
import type { Order } from '@/modules/orders/domain/entities';
import { InMemoryOrderRepository } from '@/modules/orders/infrastructure/in-memory-order.repository';

describe('Admin Backoffice (Spec 008)', () => {
  it('retorna resumo do dashboard filtrando variantes com estoque baixo <= threshold', async () => {
    const adapter = new InMemoryAdminDashboardAdapter({
      ordersByStatus: {
        PENDING_PAYMENT: 1,
        PAID: 3,
        PREPARING: 2,
        SHIPPED: 4,
        DELIVERED: 5,
        CANCELLED: 1,
        REFUNDED: 0,
      },
      paidRevenueCents: 150000,
      lowStockThreshold: 5,
      lowStockVariants: [
        {
          variantId: 'v1',
          sku: 'SKU-5',
          productId: 'p1',
          productTitle: 'Camiseta',
          availableQuantity: 5,
          reservedQuantity: 0,
        },
        {
          variantId: 'v2',
          sku: 'SKU-0',
          productId: 'p2',
          productTitle: 'Calça',
          availableQuantity: 0,
          reservedQuantity: 1,
        },
        {
          variantId: 'v3',
          sku: 'SKU-20',
          productId: 'p3',
          productTitle: 'Jaqueta',
          availableQuantity: 20,
          reservedQuantity: 0,
        },
      ],
    });

    const summary = await new GetAdminDashboardUseCase(adapter).execute(5);
    expect(summary.paidRevenueCents).toBe(150000);
    expect(summary.lowStockVariants).toHaveLength(2);
    expect(summary.lowStockVariants[0].sku).toBe('SKU-0');
    expect(summary.lowStockVariants[1].sku).toBe('SKU-5');
  });

  it('mapeia erros de autorização RBAC para 401 e 403', async () => {
    const res401 = handleAdminApiError(new CustomerError('UNAUTHORIZED', 'Autenticação necessária.'));
    expect(res401.status).toBe(401);

    const res403 = handleAdminApiError(new CustomerError('FORBIDDEN', 'Acesso restrito.'));
    expect(res403.status).toBe(403);
  });

  it('lista e atualiza produtos e variantes no catálogo administrativo', async () => {
    const repo = new InMemoryCatalogRepository();
    const cat = await repo.createCategory({
      name: 'Roupas',
      slug: 'roupas',
      isActive: true,
    });
    const created = await repo.createProduct({
      title: 'Camiseta Polo',
      slug: 'camiseta-polo',
      description: 'Algodão piquet',
      status: 'DRAFT',
      categoryId: cat.id,
      defaultImages: [],
      variants: [
        {
          sku: 'POLO-BR-M',
          combinationKey: 'default',
          priceCents: 8990,
          weightGrams: 300,
          heightCm: 4,
          widthCm: 15,
          lengthCm: 20,
          isActive: true,
          attributeValueIds: [],
          images: [],
        },
      ],
    });

    const list = await new ListAdminProductsUseCase(repo).execute({
      search: 'POLO-BR-M',
      page: 1,
      pageSize: 10,
    });
    expect(list.total).toBe(1);

    const updated = await new UpdateProductUseCase(repo).execute(created.id, {
      status: 'ACTIVE',
      variants: [
        {
          id: created.variants[0].id,
          priceCents: 9990,
          weightGrams: 300,
          heightCm: 4,
          widthCm: 15,
          lengthCm: 20,
          isActive: true,
        },
      ],
    });
    expect(updated.status).toBe('ACTIVE');
    expect(updated.variants[0].priceCents).toBe(9990);

    const fetched = await new GetAdminProductUseCase(repo).execute(created.id);
    expect(fetched.title).toBe('Camiseta Polo');
  });

  it('filtra pedidos por status/busca e exige código de rastreio ao enviar', async () => {
    const orderRepo = new InMemoryOrderRepository();
    const sampleOrder: Order = {
      id: 'ord_1',
      orderNumber: 'ORD-2026-0001',
      userId: null,
      guestAccessToken: 'tok_123',
      guestName: 'Maria Silva',
      guestEmail: 'maria@example.com',
      guestPhone: null,
      status: 'PAID',
      subtotalCents: 10000,
      shippingCents: 1500,
      discountCents: 0,
      totalCents: 11500,
      couponCode: null,
      shippingProvider: 'CORREIOS',
      shippingService: 'SEDEX',
      shippingDeliveryDays: 2,
      trackingCode: null,
      shippingRecipientName: 'Maria Silva',
      shippingPostalCode: '01001000',
      shippingStreet: 'Praça da Sé',
      shippingNumber: '10',
      shippingComplement: null,
      shippingNeighborhood: 'Sé',
      shippingCity: 'São Paulo',
      shippingState: 'SP',
      items: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    orderRepo.seed([sampleOrder]);

    const res = await new ListAdminOrdersUseCase(orderRepo).execute({
      status: 'PAID',
      search: 'maria@example.com',
      page: 1,
      pageSize: 20,
    });
    expect(res.total).toBe(1);
    expect(res.items[0].orderNumber).toBe('ORD-2026-0001');

    expect(() =>
      adminOrderTransitionSchema.parse({ targetStatus: 'SHIPPED', trackingCode: '' }),
    ).toThrow();
    expect(
      adminOrderTransitionSchema.parse({
        targetStatus: 'SHIPPED',
        trackingCode: 'BR123456789BR',
      }).trackingCode,
    ).toBe('BR123456789BR');
  });

  it('cria, lista, bloqueia duplicidade e alterna status de cupons', async () => {
    const couponRepo = new InMemoryCouponRepository();
    const created = await couponRepo.create({
      code: 'admin15',
      type: 'PERCENTAGE',
      value: 15,
      isActive: true,
    });
    expect(created.code).toBe('ADMIN15');

    await expect(
      couponRepo.create({
        code: 'ADMIN15',
        type: 'PERCENTAGE',
        value: 10,
        isActive: true,
      }),
    ).rejects.toThrow();

    const toggled = await couponRepo.update(created.id, { isActive: false });
    expect(toggled.isActive).toBe(false);
    expect(await couponRepo.listAll()).toHaveLength(1);
  });
});
