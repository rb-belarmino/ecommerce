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
    <div className="space-y-3">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Nota</th>
              <th className="px-4 py-3">Comentário</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Nenhuma avaliação registrada.
                </td>
              </tr>
            ) : (
              reviews.map((review) => (
                <tr key={review.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{review.productTitle}</td>
                  <td className="px-4 py-3">
                    <p className="text-slate-800">{review.authorName}</p>
                    {review.isVerifiedPurchase && (
                      <span className="text-[11px] font-medium text-emerald-700">
                        Compra verificada
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-amber-600">{review.rating}/5</td>
                  <td className="px-4 py-3 max-w-xs text-xs text-slate-600">{review.comment}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        review.isApproved
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {review.isApproved ? 'Visível' : 'Oculta'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleApproval(review)}
                      className="text-xs font-semibold text-blue-700 hover:underline"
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
