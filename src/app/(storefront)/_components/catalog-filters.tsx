import Link from 'next/link';
import type { Attribute, Category } from '@/modules/catalog/domain/entities';

interface CatalogFiltersProps {
  categories: Category[];
  attributes: Attribute[];
  activeCategorySlug?: string;
  selectedAttributeSlugs: string[];
  basePath: string;
}

export function CatalogFilters({
  categories,
  attributes,
  activeCategorySlug,
  selectedAttributeSlugs,
  basePath,
}: CatalogFiltersProps) {
  function toggleAttrHref(slug: string): string {
    const next = new Set(selectedAttributeSlugs);
    if (next.has(slug)) {
      next.delete(slug);
    } else {
      next.add(slug);
    }
    const params = new URLSearchParams();
    if (next.size > 0) {
      params.set('attributes', Array.from(next).join(','));
    }
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <aside className="space-y-6 rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Categorias</h3>
        <ul className="mt-2 space-y-1 text-sm">
          <li>
            <Link
              href="/"
              className={`block rounded px-2 py-1 ${
                !activeCategorySlug
                  ? 'bg-slate-900 font-medium text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Todas as categorias
            </Link>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/categories/${cat.slug}`}
                className={`block rounded px-2 py-1 ${
                  activeCategorySlug === cat.slug
                    ? 'bg-slate-900 font-medium text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {attributes.map((attr) => (
        <div key={attr.id}>
          <h3 className="text-sm font-semibold text-slate-900">{attr.name}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {attr.values.map((val) => {
              const isSelected = selectedAttributeSlugs.includes(val.slug);
              return (
                <Link
                  key={val.id}
                  href={toggleAttrHref(val.slug)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500'
                  }`}
                >
                  {val.value}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </aside>
  );
}
