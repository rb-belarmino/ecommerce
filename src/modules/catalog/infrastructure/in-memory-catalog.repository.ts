import type { Attribute, Category, Product, ProductVariant } from '../domain/entities';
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

export class InMemoryCatalogRepository implements CatalogRepositoryPort {
  private categories: Category[] = [];
  private attributes: Attribute[] = [];
  private products: Product[] = [];
  private seq = 1;

  private nextId(prefix: string): string {
    return `${prefix}_${this.seq++}`;
  }

  seed(data: { categories?: Category[]; attributes?: Attribute[]; products?: Product[] }): void {
    if (data.categories) this.categories = [...data.categories];
    if (data.attributes) this.attributes = [...data.attributes];
    if (data.products) this.products = [...data.products];
  }

  private collectDescendantCategoryIds(rootId: string): Set<string> {
    const ids = new Set<string>([rootId]);
    let added = true;
    while (added) {
      added = false;
      for (const cat of this.categories) {
        if (cat.parentId && ids.has(cat.parentId) && !ids.has(cat.id)) {
          ids.add(cat.id);
          added = true;
        }
      }
    }
    return ids;
  }

  async listActiveProducts(filter: ListProductsFilter): Promise<PaginatedResult<Product>> {
    let items = this.products.filter((p) => p.status === 'ACTIVE');

    if (filter.categorySlug) {
      const category = this.categories.find(
        (c) => c.slug === filter.categorySlug && c.isActive,
      );
      if (!category) {
        return { items: [], total: 0, page: filter.page, pageSize: filter.pageSize, totalPages: 0 };
      }
      const allowedIds = this.collectDescendantCategoryIds(category.id);
      items = items.filter((p) => allowedIds.has(p.categoryId));
    }

    if (filter.attributeValueSlugs && filter.attributeValueSlugs.length > 0) {
      const requiredSlugs = filter.attributeValueSlugs;
      items = items.filter((p) =>
        p.variants.some(
          (v) =>
            v.isActive &&
            requiredSlugs.every((slug) =>
              v.attributeValues.some((av) => av.valueSlug === slug),
            ),
        ),
      );
    }

    if (filter.query?.trim()) {
      const q = filter.query.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q)),
      );
    }

    if (filter.sort === 'price_asc' || filter.sort === 'price_desc') {
      const minEffectivePrice = (p: Product) => {
        const activePrices = p.variants
          .filter((v) => v.isActive)
          .map((v) => v.promoPriceCents ?? v.priceCents);
        return activePrices.length > 0 ? Math.min(...activePrices) : 0;
      };
      items = [...items].sort((a, b) =>
        filter.sort === 'price_asc'
          ? minEffectivePrice(a) - minEffectivePrice(b)
          : minEffectivePrice(b) - minEffectivePrice(a),
      );
    }

    const total = items.length;
    const totalPages = Math.ceil(total / filter.pageSize);
    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: items.slice(start, start + filter.pageSize),
      total,
      page: filter.page,
      pageSize: filter.pageSize,
      totalPages,
    };
  }

  async findActiveProductBySlug(slug: string): Promise<Product | null> {
    return this.products.find((p) => p.slug === slug && p.status === 'ACTIVE') ?? null;
  }

  async createProduct(input: CreateProductInput): Promise<Product> {
    if (this.products.some((p) => p.slug === input.slug)) {
      throw new CatalogError('CONFLICT', `Slug de produto já existe: ${input.slug}`);
    }
    const category = this.categories.find((c) => c.id === input.categoryId);
    if (!category) {
      throw new CatalogError('VALIDATION_ERROR', `Categoria não encontrada: ${input.categoryId}`);
    }

    const existingSkus = new Set(
      this.products.flatMap((p) => p.variants.map((v) => v.sku)),
    );
    const seenKeys = new Set<string>();

    for (const v of input.variants) {
      if (existingSkus.has(v.sku)) {
        throw new CatalogError('CONFLICT', `SKU já cadastrado: ${v.sku}`);
      }
      existingSkus.add(v.sku);
      if (seenKeys.has(v.combinationKey)) {
        throw new CatalogError(
          'CONFLICT',
          `Combinação de atributos duplicada no produto: ${v.combinationKey}`,
        );
      }
      seenKeys.add(v.combinationKey);
    }

    const productId = this.nextId('prod');
    const allAttrValues = this.attributes.flatMap((attr) =>
      attr.values.map((val) => ({ attr, val })),
    );

    const variants: ProductVariant[] = input.variants.map((v) => {
      const variantId = this.nextId('var');
      const attributeValues = v.attributeValueIds.map((id) => {
        const found = allAttrValues.find((entry) => entry.val.id === id);
        if (!found) {
          throw new CatalogError('VALIDATION_ERROR', `AttributeValue inválido: ${id}`);
        }
        return {
          attributeId: found.attr.id,
          attributeName: found.attr.name,
          attributeSlug: found.attr.slug,
          displayType: found.attr.displayType,
          valueId: found.val.id,
          value: found.val.value,
          valueSlug: found.val.slug,
          colorHex: found.val.colorHex,
        };
      });

      return {
        id: variantId,
        productId,
        sku: v.sku,
        combinationKey: v.combinationKey,
        priceCents: v.priceCents,
        promoPriceCents: v.promoPriceCents ?? null,
        weightGrams: v.weightGrams,
        heightCm: v.heightCm,
        widthCm: v.widthCm,
        lengthCm: v.lengthCm,
        isActive: v.isActive,
        attributeValues,
        images: v.images.map((img, idx) => ({
          id: this.nextId('img'),
          productId,
          variantId,
          url: img.url,
          altText: img.altText ?? null,
          sortOrder: img.sortOrder ?? idx,
          isPrimary: img.isPrimary ?? idx === 0,
        })),
      };
    });

    const product: Product = {
      id: productId,
      title: input.title,
      slug: input.slug,
      description: input.description,
      status: input.status,
      categoryId: category.id,
      category: { id: category.id, name: category.name, slug: category.slug },
      defaultImages: input.defaultImages.map((img, idx) => ({
        id: this.nextId('img'),
        productId,
        variantId: null,
        url: img.url,
        altText: img.altText ?? null,
        sortOrder: img.sortOrder ?? idx,
        isPrimary: img.isPrimary ?? idx === 0,
      })),
      variants,
    };

    this.products.push(product);
    return product;
  }

  async listActiveCategories(): Promise<Category[]> {
    return this.categories.filter((c) => c.isActive);
  }

  async createCategory(input: CreateCategoryInput): Promise<Category> {
    if (this.categories.some((c) => c.slug === input.slug)) {
      throw new CatalogError('CONFLICT', `Slug de categoria já existe: ${input.slug}`);
    }
    if (input.parentId && !this.categories.some((c) => c.id === input.parentId)) {
      throw new CatalogError('VALIDATION_ERROR', `Categoria pai não encontrada: ${input.parentId}`);
    }
    const category: Category = {
      id: this.nextId('cat'),
      name: input.name,
      slug: input.slug,
      description: input.description ?? null,
      parentId: input.parentId ?? null,
      isActive: input.isActive,
    };
    this.categories.push(category);
    return category;
  }

  async listAttributes(): Promise<Attribute[]> {
    return this.attributes;
  }

  async createAttribute(input: CreateAttributeInput): Promise<Attribute> {
    if (this.attributes.some((a) => a.slug === input.slug)) {
      throw new CatalogError('CONFLICT', `Slug de atributo já existe: ${input.slug}`);
    }
    const attributeId = this.nextId('attr');
    const seenSlugs = new Set<string>();
    const values = input.values.map((v) => {
      if (seenSlugs.has(v.slug)) {
        throw new CatalogError('CONFLICT', `Slug de valor duplicado: ${v.slug}`);
      }
      seenSlugs.add(v.slug);
      return {
        id: this.nextId('val'),
        attributeId,
        value: v.value,
        slug: v.slug,
        colorHex: v.colorHex ?? null,
      };
    });

    const attribute: Attribute = {
      id: attributeId,
      name: input.name,
      slug: input.slug,
      displayType: input.displayType,
      values,
    };
    this.attributes.push(attribute);
    return attribute;
  }

  async listAdminProducts(filter: ListAdminProductsFilter): Promise<PaginatedResult<Product>> {
    let items = [...this.products];
    if (filter.status) {
      items = items.filter((p) => p.status === filter.status);
    }
    if (filter.search) {
      const q = filter.search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q)),
      );
    }

    const total = items.length;
    const totalPages = Math.ceil(total / filter.pageSize);
    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: items.slice(start, start + filter.pageSize),
      total,
      page: filter.page,
      pageSize: filter.pageSize,
      totalPages,
    };
  }

  async findAdminProductById(productId: string): Promise<Product | null> {
    return this.products.find((p) => p.id === productId) ?? null;
  }

  async updateProduct(productId: string, input: UpdateProductInput): Promise<Product> {
    const idx = this.products.findIndex((p) => p.id === productId);
    if (idx === -1) {
      throw new CatalogError('NOT_FOUND', `Produto não encontrado: ${productId}`);
    }
    const current = this.products[idx];
    const nextCategory = input.categoryId
      ? this.categories.find((c) => c.id === input.categoryId)
      : current.category;
    if (!nextCategory) {
      throw new CatalogError('VALIDATION_ERROR', `Categoria não encontrada: ${input.categoryId}`);
    }

    const variantUpdates = new Map((input.variants ?? []).map((v) => [v.id, v]));
    const updated: Product = {
      ...current,
      title: input.title ?? current.title,
      description: input.description ?? current.description,
      status: input.status ?? current.status,
      categoryId: input.categoryId ?? current.categoryId,
      category: { id: nextCategory.id, name: nextCategory.name, slug: nextCategory.slug },
      defaultImages:
        input.defaultImages !== undefined
          ? input.defaultImages.map((img, i) => ({
              id: `img-${productId}-${i}`,
              productId,
              variantId: null,
              url: img.url,
              altText: img.altText ?? null,
              sortOrder: img.sortOrder ?? i,
              isPrimary: img.isPrimary ?? i === 0,
            }))
          : current.defaultImages,
      variants: current.variants.map((v) => {
        const patch = variantUpdates.get(v.id);
        return patch ? { ...v, ...patch } : v;
      }),
    };
    this.products[idx] = updated;
    return updated;
  }

  private readonly activeReservedProductIds = new Set<string>();

  setActiveReservationForProduct(productId: string, active: boolean): void {
    if (active) {
      this.activeReservedProductIds.add(productId);
    } else {
      this.activeReservedProductIds.delete(productId);
    }
  }

  async hasActiveStockReservation(productId: string): Promise<boolean> {
    return this.activeReservedProductIds.has(productId);
  }

  async deleteProduct(productId: string): Promise<void> {
    const idx = this.products.findIndex((p) => p.id === productId);
    if (idx === -1) {
      throw new CatalogError('NOT_FOUND', `Produto não encontrado: ${productId}`);
    }
    this.products.splice(idx, 1);
  }
}
