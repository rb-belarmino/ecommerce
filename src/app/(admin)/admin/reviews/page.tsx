import { ListAdminReviewsUseCase } from '@/modules/reviews/application/list-admin-reviews.use-case';
import { createReviewsDeps } from '@/modules/reviews/infrastructure/reviews-container';
import { ReviewsModerationTable } from './reviews-moderation-table';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  const { repository } = createReviewsDeps();
  const reviews = await new ListAdminReviewsUseCase(repository).execute();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Avaliações de Produtos</h1>
        <p className="text-sm text-slate-600">
          Modere comentários enviados pelos clientes (aprovar ou ocultar da loja).
        </p>
      </div>
      <ReviewsModerationTable initialReviews={reviews} />
    </div>
  );
}
