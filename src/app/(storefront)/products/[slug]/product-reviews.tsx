'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ProductReview } from '@/modules/reviews/domain/entities';

export function ProductReviewsSection({
  productSlug,
  initialAverageRating,
  initialTotalReviews,
  initialReviews,
  isAuthenticated,
}: {
  productSlug: string;
  initialAverageRating: number;
  initialTotalReviews: number;
  initialReviews: ProductReview[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [averageRating, setAverageRating] = useState(initialAverageRating);
  const [totalReviews, setTotalReviews] = useState(initialTotalReviews);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/products/${productSlug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          title: title.trim() || null,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Não foi possível enviar sua avaliação.');
        return;
      }

      const nextReviews = [data as ProductReview, ...reviews];
      const nextTotal = nextReviews.length;
      const nextAvg = Number(
        (nextReviews.reduce((acc, r) => acc + r.rating, 0) / nextTotal).toFixed(1),
      );

      setReviews(nextReviews);
      setTotalReviews(nextTotal);
      setAverageRating(nextAvg);
      setTitle('');
      setComment('');
      setSuccess('Avaliação publicada com sucesso!');
      router.refresh();
    } catch {
      setError('Falha ao enviar avaliação.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Avaliações de Clientes</h2>
          <p className="text-sm text-slate-600">
            {totalReviews === 0
              ? 'Ainda não há avaliações para este produto.'
              : `Nota média ${averageRating.toFixed(1)} de 5 (${totalReviews} avaliação(ões))`}
          </p>
        </div>
        {totalReviews > 0 && (
          <div className="rounded-xl bg-amber-50 px-4 py-2 text-center">
            <span className="text-2xl font-bold text-amber-600">★ {averageRating.toFixed(1)}</span>
          </div>
        )}
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Deixe sua avaliação</h3>
          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {success}
            </p>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Nota</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={5}>5 estrelas — Excelente</option>
                <option value={4}>4 estrelas — Muito bom</option>
                <option value={3}>3 estrelas — Bom</option>
                <option value={2}>2 estrelas — Regular</option>
                <option value={1}>1 estrela — Insatisfeito</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Título (opcional)
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Resumo da sua experiência"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Comentário</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Conte o que achou do produto..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? 'Enviando...' : 'Publicar Avaliação'}
          </button>
        </form>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          Quer avaliar este produto?{' '}
          <Link
            href={`/login?redirect=/products/${productSlug}`}
            className="font-semibold text-slate-900 underline"
          >
            Faça login na sua conta
          </Link>
          .
        </div>
      )}

      <div className="space-y-3">
        {reviews.map((review) => (
          <article key={review.id} className="rounded-xl border border-slate-100 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-amber-600">
                  {'★'.repeat(review.rating)}
                  {'☆'.repeat(5 - review.rating)}
                </span>
                <span className="text-sm font-semibold text-slate-900">{review.authorName}</span>
                {review.isVerifiedPurchase && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Compra verificada
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-400">
                {new Date(review.createdAt).toLocaleDateString('pt-BR')}
              </span>
            </div>
            {review.title && (
              <p className="mt-1.5 text-sm font-semibold text-slate-800">{review.title}</p>
            )}
            <p className="mt-1 text-sm text-slate-600">{review.comment}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
