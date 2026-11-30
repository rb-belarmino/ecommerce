'use client';

import { useState } from 'react';
import type { ProductImageDraft } from '../new/variant-matrix-builder';

export function ProductImagesEditor({
  images,
  onChange,
  title = 'Imagens do Produto',
  description = 'Envie arquivos (Vercel Blob em produção / local em dev) ou informe uma URL/caminho.',
}: {
  images: ProductImageDraft[];
  onChange: (next: ProductImageDraft[]) => void;
  title?: string;
  description?: string;
}) {
  const [manualUrl, setManualUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function addImage(url: string) {
    const trimmed = url.trim();
    if (!trimmed) return;
    const next: ProductImageDraft[] = [
      ...images,
      {
        url: trimmed,
        altText: '',
        sortOrder: images.length,
        isPrimary: images.length === 0,
      },
    ];
    onChange(next);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);
    setUploading(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/admin/uploads', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          setUploadError(data.error ?? `Falha ao enviar ${file.name}.`);
          break;
        }
        uploadedUrls.push(data.url);
      }

      if (uploadedUrls.length > 0) {
        const baseLen = images.length;
        const added: ProductImageDraft[] = uploadedUrls.map((url, idx) => ({
          url,
          altText: '',
          sortOrder: baseLen + idx,
          isPrimary: baseLen === 0 && idx === 0,
        }));
        onChange([...images, ...added]);
      }
    } catch {
      setUploadError('Erro de conexão ao enviar imagem.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function setPrimary(index: number) {
    onChange(
      images.map((img, idx) => ({
        ...img,
        isPrimary: idx === index,
      })),
    );
  }

  function removeAt(index: number) {
    const remaining = images
      .filter((_, idx) => idx !== index)
      .map((img, idx) => ({ ...img, sortOrder: idx }));
    if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
      remaining[0].isPrimary = true;
    }
    onChange(remaining);
  }

  function updateAltText(index: number, altText: string) {
    onChange(images.map((img, idx) => (idx === index ? { ...img, altText } : img)));
  }

  return (
    <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
      <div>
        <h2 className="text-base font-semibold text-[#222222]">{title}</h2>
        <p className="text-xs text-[#6a6a6a]">{description}</p>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-3 py-2 text-xs text-[#c13515]"
        >
          {uploadError}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="btn-secondary-sm cursor-pointer">
          {uploading ? 'Enviando...' : '+ Upload de imagem'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            multiple
            disabled={uploading}
            onChange={handleFileUpload}
            className="sr-only"
          />
        </label>

        <div className="flex min-w-60 flex-1 gap-2">
          <input
            type="text"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="Ou cole URL (https://...) ou caminho (/images/...)"
            aria-label="URL ou caminho da imagem"
            className="input-field-compact flex-1"
          />
          <button
            type="button"
            onClick={() => {
              addImage(manualUrl);
              setManualUrl('');
            }}
            className="btn-secondary-sm"
          >
            Adicionar URL
          </button>
        </div>
      </div>

      {images.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#dddddd] px-4 py-5 text-center text-xs text-[#6a6a6a]">
          Nenhuma imagem adicionada ainda.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => (
            <li
              key={`${img.url}-${idx}`}
              className="flex flex-col gap-2 rounded-xl border border-[#ebebeb] bg-[#f7f7f7] p-3"
            >
              <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-lg bg-[#ffffff] border border-[#ebebeb]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.altText || `Imagem ${idx + 1}`}
                  className="max-h-full max-w-full object-contain"
                />
                {img.isPrimary && (
                  <span className="absolute left-2 top-2 rounded-full bg-[#222222] px-2 py-0.5 text-[10px] font-semibold text-[#ffffff]">
                    Principal
                  </span>
                )}
              </div>

              <p className="truncate text-[11px] text-[#6a6a6a]" title={img.url}>
                {img.url}
              </p>

              <input
                type="text"
                value={img.altText}
                onChange={(e) => updateAltText(idx, e.target.value)}
                placeholder="Texto alternativo (alt)"
                aria-label={`Texto alternativo da imagem ${idx + 1}`}
                className="input-field-compact text-xs"
              />

              <div className="flex items-center justify-between pt-1 text-xs">
                {!img.isPrimary ? (
                  <button
                    type="button"
                    onClick={() => setPrimary(idx)}
                    className="font-semibold text-[#222222] hover:underline"
                  >
                    Definir principal
                  </button>
                ) : (
                  <span className="text-[#6a6a6a]">Imagem principal</span>
                )}
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  className="font-semibold text-[#c13515] hover:underline"
                >
                  Remover
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
