import { Prisma, type PrismaClient } from '@prisma/client';
import type { Attribute, Category, Product, ProductImage } from '../domain/entities';
import { CatalogError } from '../domain/errors';
import type {
  CatalogRepositoryPort,
  CreateAttributeInput,
  CreateCategoryInput,
  CreateProductInput,
  ListAdminProductsFilter,
  ListProductsFilter,
  PaginatedResult,
  UpdateProductInput,
} from '../ports/catalog-repository.port';

const productInclude = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { sortOrder: 'asc' as const } },
  variants: {
    include: {
      images: { orderBy: { sortOrder: 'asc' as const } },
      attributeValues: {
        include: {
          attributeValue: {
            include: { attribute: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductInclude;

type PrismaProductWithRelations = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function mapProduct(row: PrismaProductWithRelations): Product {
  const defaultImages: ProductImage[] = row.images
    .filter((img) => img.variantId === null)
    .map((img) => ({
      id: img.id,
      productId: img.productId,
      variantId: null,
      url: img.url,
      altText: img.altText,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
    }));

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    status: row.status,
    categoryId: row.categoryId,
    category: row.category,
    defaultImages,
    variants: row.variants.map((v) => ({
      id: v.id,
      productId: v.productId,
      sku: v.sku,
      combinationKey: v.combinationKey,
      priceCents: v.priceCents,
      promoPriceCents: v.promoPriceCents,
      weightGrams: v.weightGrams,
      heightCm: v.heightCm,
      widthCm: v.widthCm,
      lengthCm: v.lengthCm,
      isActive: v.isActive,
      images: v.images.map((img) => ({
        id: img.id,
        productId: img.productId,
        variantId: img.variantId,
        url: img.url,
        altText: img.altText,
        sortOrder: img.sortOrder,
        isPrimary: img.isPrimary,
      })),
      attributeValues: v.attributeValues.map((av) => ({
        attributeId: av.attributeValue.attribute.id,
        attributeName: av.attributeValue.attribute.name,
        attributeSlug: av.attributeValue.attribute.slug,
        displayType: av.attributeValue.attribute.displayType,
        valueId: av.attributeValue.id,
        value: av.attributeValue.value,
        valueSlug: av.attributeValue.slug,
        colorHex: av.attributeValue.colorHex,
      })),
    })),
  };
}

export class PrismaCatalogRepository implements CatalogRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  private async collectDescendantCategoryIds(categorySlug: string): Promise<string[] | null> {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, slug: true, parentId: true },
    });
    const root = categories.find((c) => c.slug === categorySlug);
    if (!root) return null;

    const ids = new Set<string>([root.id]);
    let added = true;
    while (added) {
      added = false;
      for (const c of categories) {
        if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) {
          ids.add(c.id);
          added = true;
        }
      }
    }
    return Array.from(ids);
  }

  async listActiveProducts(filter: ListProductsFilter): Promise<PaginatedResult<Product>> {
    const where: Prisma.ProductWhereInput = { status: 'ACTIVE' };

    if (filter.categorySlug) {
      const categoryIds = await this.collectDescendantCategoryIds(filter.categorySlug);
      if (!categoryIds) {
        return { items: [], total: 0, page: filter.page, pageSize: filter.pageSize, totalPages: 0 };
      }
      where.categoryId = { in: categoryIds };
    }

    if (filter.attributeValueSlugs && filter.attributeValueSlugs.length > 0) {
      where.variants = {
        some: {
          isActive: true,
          AND: filter.attributeValueSlugs.map((slug) => ({
            attributeValues: {
              some: { attributeValue: { slug } },
            },
          })),
        },
      };
    }

    if (filter.query?.trim()) {
      const q = filter.query.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    if (filter.sort === 'price_asc' || filter.sort === 'price_desc') {
      const rows = await this.prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: { createdAt: 'desc' },
      });
      const mapped = rows.map(mapProduct);
      const minEffectivePrice = (p: Product) => {
        const activePrices = p.variants
          .filter((v) => v.isActive)
          .map((v) => v.promoPriceCents ?? v.priceCents);
        return activePrices.length > 0 ? Math.min(...activePrices) : 0;
      };
      mapped.sort((a, b) =>
        filter.sort === 'price_asc'
          ? minEffectivePrice(a) - minEffectivePrice(b)
          : minEffectivePrice(b) - minEffectivePrice(a),
      );
      const total = mapped.length;
      const start = (filter.page - 1) * filter.pageSize;
      return {
        items: mapped.slice(start, start + filter.pageSize),
        total,
        page: filter.page,
        pageSize: filter.pageSize,
        totalPages: Math.ceil(total / filter.pageSize),
      };
    }

    const [total, rows] = await Promise.all([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
    ]);

    return {
      items: rows.map(mapProduct),
      total,
      page: filter.page,
      pageSize: filter.pageSize,
      totalPages: Math.ceil(total / filter.pageSize),
    };
  }

  async findActiveProductBySlug(slug: string): Promise<Product | null> {
    const row = await this.prisma.product.findFirst({
      where: { slug, status: 'ACTIVE' },
      include: productInclude,
    });
    return row ? mapProduct(row) : null;
  }

  async createProduct(input: CreateProductInput): Promise<Product> {
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: {
            title: input.title,
            slug: input.slug,
            description: input.description,
            status: input.status,
            categoryId: input.categoryId,
            images: {
              create: input.defaultImages.map((img, idx) => ({
                url: img.url,
                altText: img.altText ?? null,
                sortOrder: img.sortOrder ?? idx,
                isPrimary: img.isPrimary ?? idx === 0,
              })),
            },
          },
        });

        for (const v of input.variants) {
          const variant = await tx.productVariant.create({
            data: {
              productId: product.id,
              sku: v.sku,
              combinationKey: v.combinationKey,
              priceCents: v.priceCents,
              promoPriceCents: v.promoPriceCents ?? null,
              weightGrams: v.weightGrams,
              heightCm: v.heightCm,
              widthCm: v.widthCm,
              lengthCm: v.lengthCm,
              isActive: v.isActive,
              attributeValues: {
                create: v.attributeValueIds.map((attributeValueId) => ({
                  attributeValueId,
                })),
              },
            },
          });

          if (v.images.length > 0) {
            await tx.productImage.createMany({
              data: v.images.map((img, idx) => ({
                productId: product.id,
                variantId: variant.id,
                url: img.url,
                altText: img.altText ?? null,
                sortOrder: img.sortOrder ?? idx,
                isPrimary: img.isPrimary ?? idx === 0,
              })),
            });
          }
        }

        return tx.product.findUniqueOrThrow({
          where: { id: product.id },
          include: productInclude,
        });
      });

      return mapProduct(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new CatalogError('CONFLICT', 'Conflito de unicidade (slug, SKU ou combinação duplicada).');
        }
        if (error.code === 'P2003') {
          throw new CatalogError('VALIDATION_ERROR', 'Referência inválida (categoria ou atributo inexistente).');
        }
      }
      throw error;
    }
  }

  async listActiveCategories(): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async createCategory(input: CreateCategoryInput): Promise<Category> {
    try {
      return await this.prisma.category.create({
        data: {
          name: input.name,
          slug: input.slug,
          description: input.description ?? null,
          parentId: input.parentId ?? null,
          isActive: input.isActive,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new CatalogError('CONFLICT', `Slug de categoria já existe: ${input.slug}`);
        }
        if (error.code === 'P2003') {
          throw new CatalogError('VALIDATION_ERROR', 'Categoria pai não encontrada.');
        }
      }
      throw error;
    }
  }

  async listAttributes(): Promise<Attribute[]> {
    return this.prisma.attribute.findMany({
      include: { values: { orderBy: { value: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  async createAttribute(input: CreateAttributeInput): Promise<Attribute> {
    try {
      return await this.prisma.attribute.create({
        data: {
          name: input.name,
          slug: input.slug,
          displayType: input.displayType,
          values: {
            create: input.values.map((v) => ({
              value: v.value,
              slug: v.slug,
              colorHex: v.colorHex ?? null,
            })),
          },
        },
        include: { values: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new CatalogError('CONFLICT', `Slug de atributo ou valor já existe: ${input.slug}`);
      }
      throw error;
    }
  }

  async listAdminProducts(filter: ListAdminProductsFilter): Promise<PaginatedResult<Product>> {
    const where: Prisma.ProductWhereInput = {};
    if (filter.status) {
      where.status = filter.status;
    }
    if (filter.search) {
      const q = filter.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
        { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    const skip = (filter.page - 1) * filter.pageSize;
    const [rows, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: filter.pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: rows.map(mapProduct),
      total,
      page: filter.page,
      pageSize: filter.pageSize,
      totalPages: Math.ceil(total / filter.pageSize),
    };
  }

  async findAdminProductById(productId: string): Promise<Product | null> {
    const row = await this.prisma.product.findUnique({
      where: { id: productId },
      include: productInclude,
    });
    return row ? mapProduct(row) : null;
  }

  async updateProduct(productId: string, input: UpdateProductInput): Promise<Product> {
    const existing = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!existing) {
      throw new CatalogError('NOT_FOUND', `Produto não encontrado: ${productId}`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: {
          title: input.title,
          description: input.description,
          status: input.status,
          categoryId: input.categoryId,
        },
      });

      if (input.defaultImages !== undefined) {
        await tx.productImage.deleteMany({
          where: { productId, variantId: null },
        });
        if (input.defaultImages.length > 0) {
          await tx.productImage.createMany({
            data: input.defaultImages.map((img, idx) => ({
              productId,
              variantId: null,
              url: img.url,
              altText: img.altText ?? null,
              sortOrder: img.sortOrder ?? idx,
              isPrimary: img.isPrimary ?? idx === 0,
            })),
          });
        }
      }

      if (input.variants && input.variants.length > 0) {
        for (const variant of input.variants) {
          await tx.productVariant.updateMany({
            where: { id: variant.id, productId },
            data: {
              priceCents: variant.priceCents,
              promoPriceCents: variant.promoPriceCents,
              weightGrams: variant.weightGrams,
              heightCm: variant.heightCm,
              widthCm: variant.widthCm,
              lengthCm: variant.lengthCm,
              isActive: variant.isActive,
            },
          });
        }
      }
    });

    const updated = await this.findAdminProductById(productId);
    if (!updated) {
      throw new CatalogError('NOT_FOUND', `Produto não encontrado: ${productId}`);
    }
    return updated;
  }

  async hasActiveStockReservation(productId: string): Promise<boolean> {
    const count = await this.prisma.stockReservationItem.count({
      where: {
        variant: { productId },
        reservation: { status: 'ACTIVE' },
      },
    });
    return count > 0;
  }

  async deleteProduct(productId: string): Promise<void> {
    await this.prisma.product.delete({
      where: { id: productId },
    });
  }
}
