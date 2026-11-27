import { ListAdminReviewsUseCase } from '@/modules/reviews/application/list-admin-reviews.use-case';
import { createReviewsDeps } from '@/modules/reviews/infrastructure/reviews-container';
import { ReviewsModerationTable } from './reviews-moderation-table';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  const { repository } = createReviewsDeps();
  const reviews = await new ListAdminReviewsUseCase(repository).execute();

  return (
    <div className="space-y-6">
      <div className="border-b border-[#ebebeb] pb-4">
        <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
          Avaliações de Produtos
        </h1>
        <p className="text-sm text-[#6a6a6a]">
          Modere comentários enviados pelos clientes (aprovar ou ocultar da loja).
        </p>
      </div>
      <ReviewsModerationTable initialReviews={reviews} />
    </div>
  );
}
