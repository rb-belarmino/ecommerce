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
    <section className="space-y-8 border-t border-[#dddddd] pt-10">
      <div className="flex flex-col items-center justify-between gap-6 border-b border-[#ebebeb] pb-8 sm:flex-row">
        <div>
          <h2 className="text-[21px] font-bold leading-[1.43] text-[#222222]">
            Avaliações de Clientes
          </h2>
          <p className="mt-1 text-sm text-[#6a6a6a]">
            {totalReviews === 0
              ? 'Ainda não há avaliações para este produto.'
              : `Média baseada em ${totalReviews} avaliação(ões)`}
          </p>
        </div>

        {totalReviews > 0 && (
          <div className="flex items-center gap-3 text-[#222222]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 44"
              className="h-12 w-6 fill-none stroke-[#222222]"
              strokeWidth="1.6"
            >
              <path d="M18 4C11 9 7 16 7 22c0 7 4 13 11 18" strokeLinecap="round" />
              <path d="M12 10c-3 0-5 2-6 4M10 17c-3 0-5 2-6 4M10 25c-3 0-5 2-6 4M12 33c-3 0-5 1-6 3" />
            </svg>
            <span className="text-[64px] font-bold leading-[1.1] tracking-[-1px]">
              {averageRating.toFixed(1)}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 44"
              className="h-12 w-6 fill-none stroke-[#222222]"
              strokeWidth="1.6"
            >
              <path d="M6 4c7 5 11 12 11 18 0 7-4 13-11 18" strokeLinecap="round" />
              <path d="M12 10c3 0 5 2 6 4M14 17c3 0 5 2 6 4M14 25c3 0 5 2 6 4M12 33c3 0 5 1 6 3" />
            </svg>
          </div>
        )}
      </div>

      {isAuthenticated ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#f7f7f7] p-6"
        >
          <h3 className="text-base font-semibold text-[#222222]">Deixe sua avaliação</h3>
          {error && (
            <p className="rounded-lg border border-[#c13515]/30 bg-[#ffffff] px-3 py-2 text-xs text-[#c13515]">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-lg border border-[#dddddd] bg-[#ffffff] px-3 py-2 text-xs text-[#222222]">
              {success}
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="review-rating" className="block text-sm font-medium text-[#6a6a6a]">
                Nota
              </label>
              <select
                id="review-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="input-field mt-1.5"
              >
                <option value={5}>5 estrelas — Excelente</option>
                <option value={4}>4 estrelas — Muito bom</option>
                <option value={3}>3 estrelas — Bom</option>
                <option value={2}>2 estrelas — Regular</option>
                <option value={1}>1 estrela — Insatisfeito</option>
              </select>
            </div>
            <div>
              <label htmlFor="review-title" className="block text-sm font-medium text-[#6a6a6a]">
                Título (opcional)
              </label>
              <input
                id="review-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Resumo da sua experiência"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="block text-sm font-medium text-[#6a6a6a]">
              Comentário
            </label>
            <textarea
              id="review-comment"
              required
              minLength={5}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Conte o que achou do produto..."
              className="input-field mt-1.5 min-h-24"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary-sm">
            {submitting ? 'Enviando...' : 'Publicar Avaliação'}
          </button>
        </form>
      ) : (
        <div className="rounded-[14px] border border-[#dddddd] bg-[#f7f7f7] px-5 py-4 text-sm text-[#3f3f3f]">
          Quer avaliar este produto?{' '}
          <Link
            href={`/login?redirect=/products/${productSlug}`}
            className="font-semibold text-[#ff385c] underline underline-offset-2 hover:text-[#e00b41]"
          >
            Faça login na sua conta
          </Link>
          .
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {reviews.map((review) => (
          <article
            key={review.id}
            className="space-y-2 rounded-[14px] border border-[#ebebeb] bg-[#ffffff] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#222222]">
                  {'★'.repeat(review.rating)}
                  <span className="text-[#dddddd]">{'★'.repeat(5 - review.rating)}</span>
                </span>
                <span className="text-sm font-semibold text-[#222222]">{review.authorName}</span>
                {review.isVerifiedPurchase && (
                  <span className="rounded-full bg-[#f7f7f7] px-2.5 py-0.5 text-[11px] font-semibold text-[#222222]">
                    Compra verificada
                  </span>
                )}
              </div>
              <span className="text-xs text-[#6a6a6a]">
                {new Date(review.createdAt).toLocaleDateString('pt-BR')}
              </span>
            </div>
            {review.title && (
              <p className="text-sm font-semibold text-[#222222]">{review.title}</p>
            )}
            <p className="text-sm leading-relaxed text-[#3f3f3f]">{review.comment}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
