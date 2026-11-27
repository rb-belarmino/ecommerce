import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { ModerateReviewUseCase } from '@/modules/reviews/application/moderate-review.use-case';
import { handleReviewApiError } from '@/modules/reviews/infrastructure/http-error';
import { createReviewsDeps } from '@/modules/reviews/infrastructure/reviews-container';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ reviewId: string }> },
) {
  try {
    await requireAdmin();
    const { reviewId } = await context.params;
    const body = await request.json();

    const { repository } = createReviewsDeps();
    const updated = await new ModerateReviewUseCase(repository).execute(reviewId, body);
    return NextResponse.json(updated);
  } catch (error) {
    return handleReviewApiError(error);
  }
}
