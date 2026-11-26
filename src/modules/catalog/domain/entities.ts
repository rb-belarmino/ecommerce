export type AttributeDisplayType = 'TEXT' | 'COLOR_SWATCH';
export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  isActive: boolean;
}

export interface AttributeValue {
  id: string;
  attributeId: string;
  value: string;
  slug: string;
  colorHex: string | null;
}

export interface Attribute {
  id: string;
  name: string;
  slug: string;
  displayType: AttributeDisplayType;
  values: AttributeValue[];
}

export interface ProductImage {
  id: string;
  productId: string;
  variantId: string | null;
  url: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductVariantAttributeOption {
  attributeId: string;
  attributeName: string;
  attributeSlug: string;
  displayType: AttributeDisplayType;
  valueId: string;
  value: string;
  valueSlug: string;
  colorHex: string | null;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  combinationKey: string;
  priceCents: number;
  promoPriceCents: number | null;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
  isActive: boolean;
  attributeValues: ProductVariantAttributeOption[];
  images: ProductImage[];
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: ProductStatus;
  categoryId: string;
  category: Pick<Category, 'id' | 'name' | 'slug'>;
  defaultImages: ProductImage[];
  variants: ProductVariant[];
}
