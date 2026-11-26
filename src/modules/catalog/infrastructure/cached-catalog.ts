import { unstable_cache } from 'next/cache';
import { GetProductBySlugUseCase } from '../application/get-product-by-slug.use-case';
import {
  ListAttributesUseCase,
  ListCategoriesUseCase,
  ListProductsUseCase,
} from '../application/list-products.use-case';
import type { ListProductsFilter } from '../ports/catalog-repository.port';
import { createCatalogDeps } from './catalog-container';

const CATALOG_REVALIDATE_SECONDS = 60;

export const getCachedProductBySlug = unstable_cache(
  async (slug: string) => {
    const { repository, availability } = createCatalogDeps();
    return new GetProductBySlugUseCase(repository, availability).execute(slug);
  },
  ['catalog-product-by-slug'],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ['catalog'] },
);

export const getCachedProductsList = unstable_cache(
  async (filter: ListProductsFilter) => {
    const { repository, availability } = createCatalogDeps();
    return new ListProductsUseCase(repository, availability).execute(filter);
  },
  ['catalog-products-list'],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ['catalog'] },
);

export const getCachedCategories = unstable_cache(
  async () => {
    const { repository } = createCatalogDeps();
    return new ListCategoriesUseCase(repository).execute();
  },
  ['catalog-categories'],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ['catalog'] },
);

export const getCachedAttributes = unstable_cache(
  async () => {
    const { repository } = createCatalogDeps();
    return new ListAttributesUseCase(repository).execute();
  },
  ['catalog-attributes'],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ['catalog'] },
);
