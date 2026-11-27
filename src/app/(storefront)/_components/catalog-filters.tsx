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
    <aside className="h-fit space-y-6 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
      <div>
        <h3 className="text-sm font-semibold text-[#222222]">Categorias</h3>
        <ul className="mt-3 space-y-1 text-sm">
          <li>
            <Link
              href="/"
              className={`block rounded-lg px-3 py-2 transition ${
                !activeCategorySlug
                  ? 'bg-[#222222] font-medium text-[#ffffff]'
                  : 'text-[#3f3f3f] hover:bg-[#f7f7f7]'
              }`}
            >
              Todas as categorias
            </Link>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/categories/${cat.slug}`}
                className={`block rounded-lg px-3 py-2 transition ${
                  activeCategorySlug === cat.slug
                    ? 'bg-[#222222] font-medium text-[#ffffff]'
                    : 'text-[#3f3f3f] hover:bg-[#f7f7f7]'
                }`}
              >
                {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {attributes.map((attr) => (
        <div key={attr.id} className="border-t border-[#ebebeb] pt-5">
          <h3 className="text-sm font-semibold text-[#222222]">{attr.name}</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {attr.values.map((val) => {
              const isSelected = selectedAttributeSlugs.includes(val.slug);
              return (
                <Link
                  key={val.id}
                  href={toggleAttrHref(val.slug)}
                  className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                    isSelected
                      ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                      : 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:border-[#222222]'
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
