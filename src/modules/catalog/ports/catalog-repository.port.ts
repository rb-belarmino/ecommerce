import type {
  Attribute,
  AttributeDisplayType,
  Category,
  Product,
  ProductStatus,
} from '../domain/entities';

export interface ListProductsFilter {
  categorySlug?: string;
  attributeValueSlugs?: string[];
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  isActive: boolean;
}

export interface CreateAttributeInput {
  name: string;
  slug: string;
  displayType: AttributeDisplayType;
  values: Array<{
    value: string;
    slug: string;
    colorHex?: string | null;
  }>;
}

export interface CreateProductVariantInput {
  sku: string;
  combinationKey: string;
  priceCents: number;
  promoPriceCents?: number | null;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
  isActive: boolean;
  attributeValueIds: string[];
  images: Array<{
    url: string;
    altText?: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>;
}

export interface CreateProductInput {
  title: string;
  slug: string;
  description: string;
  status: ProductStatus;
  categoryId: string;
  defaultImages: Array<{
    url: string;
    altText?: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>;
  variants: CreateProductVariantInput[];
}

export interface CatalogRepositoryPort {
  listActiveProducts(filter: ListProductsFilter): Promise<PaginatedResult<Product>>;
  findActiveProductBySlug(slug: string): Promise<Product | null>;
  createProduct(input: CreateProductInput): Promise<Product>;
  listActiveCategories(): Promise<Category[]>;
  createCategory(input: CreateCategoryInput): Promise<Category>;
  listAttributes(): Promise<Attribute[]>;
  createAttribute(input: CreateAttributeInput): Promise<Attribute>;
}
