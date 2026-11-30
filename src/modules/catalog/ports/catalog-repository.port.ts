import type {
  Attribute,
  AttributeDisplayType,
  Category,
  Product,
  ProductStatus,
} from '../domain/entities';

export type ProductSortOption = 'newest' | 'price_asc' | 'price_desc';

export interface ListProductsFilter {
  categorySlug?: string;
  attributeValueSlugs?: string[];
  query?: string;
  sort?: ProductSortOption;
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

export interface ListAdminProductsFilter {
  search?: string;
  status?: ProductStatus;
  page: number;
  pageSize: number;
}

export interface UpdateProductInput {
  title?: string;
  description?: string;
  status?: ProductStatus;
  categoryId?: string;
  defaultImages?: Array<{
    url: string;
    altText?: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>;
  variants?: Array<{
    id: string;
    priceCents: number;
    promoPriceCents?: number | null;
    weightGrams: number;
    heightCm: number;
    widthCm: number;
    lengthCm: number;
    isActive: boolean;
  }>;
}

export interface CatalogRepositoryPort {
  listActiveProducts(filter: ListProductsFilter): Promise<PaginatedResult<Product>>;
  findActiveProductBySlug(slug: string): Promise<Product | null>;
  listAdminProducts(filter: ListAdminProductsFilter): Promise<PaginatedResult<Product>>;
  findAdminProductById(productId: string): Promise<Product | null>;
  createProduct(input: CreateProductInput): Promise<Product>;
  updateProduct(productId: string, input: UpdateProductInput): Promise<Product>;
  hasActiveStockReservation(productId: string): Promise<boolean>;
  deleteProduct(productId: string): Promise<void>;
  listActiveCategories(): Promise<Category[]>;
  createCategory(input: CreateCategoryInput): Promise<Category>;
  listAttributes(): Promise<Attribute[]>;
  createAttribute(input: CreateAttributeInput): Promise<Attribute>;
}
