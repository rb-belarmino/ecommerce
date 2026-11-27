'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { AdminProductReviewItem } from '@/modules/reviews/domain/entities';

export function ReviewsModerationTable({
  initialReviews,
}: {
  initialReviews: AdminProductReviewItem[];
}) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [error, setError] = useState<string | null>(null);

  async function toggleApproval(review: AdminProductReviewItem) {
    setError(null);
    const res = await fetch(`/api/admin/reviews/${review.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isApproved: !review.isApproved }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Erro ao moderar avaliação.');
      return;
    }
    setReviews((prev) =>
      prev.map((r) => (r.id === review.id ? { ...r, isApproved: data.isApproved } : r)),
    );
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-4 py-2.5 text-sm text-[#c13515]"
        >
          {error}
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label="Moderação de avaliações"
        className="table-wrapper"
      >
        <table className="text-left text-sm">
          <thead className="text-xs">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Nota</th>
              <th className="px-4 py-3">Comentário</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ação</th>
            </tr>
          </thead>
          <tbody>
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#6a6a6a]">
                  Nenhuma avaliação registrada.
                </td>
              </tr>
            ) : (
              reviews.map((review) => (
                <tr key={review.id} className="hover:bg-[#f7f7f7]">
                  <td className="px-4 py-3 font-medium text-[#222222]">{review.productTitle}</td>
                  <td className="px-4 py-3">
                    <p className="text-[#222222]">{review.authorName}</p>
                    {review.isVerifiedPurchase && (
                      <span className="text-[11px] font-medium text-[#6a6a6a]">
                        Compra verificada
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#222222]">{review.rating}/5</td>
                  <td className="max-w-xs px-4 py-3 text-xs text-[#3f3f3f]">{review.comment}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        review.isApproved
                          ? 'bg-[#222222] text-[#ffffff]'
                          : 'bg-[#f2f2f2] text-[#6a6a6a]'
                      }`}
                    >
                      {review.isApproved ? 'Visível' : 'Oculta'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleApproval(review)}
                      className="text-xs font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline"
                    >
                      {review.isApproved ? 'Ocultar' : 'Aprovar'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
