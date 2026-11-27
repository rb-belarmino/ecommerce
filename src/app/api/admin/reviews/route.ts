import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { ListAdminReviewsUseCase } from '@/modules/reviews/application/list-admin-reviews.use-case';
import { handleReviewApiError } from '@/modules/reviews/infrastructure/http-error';
import { createReviewsDeps } from '@/modules/reviews/infrastructure/reviews-container';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const approvedParam = searchParams.get('approved');
    const isApproved =
      approvedParam === 'true' ? true : approvedParam === 'false' ? false : undefined;

    const { repository } = createReviewsDeps();
    const items = await new ListAdminReviewsUseCase(repository).execute({ isApproved });
    return NextResponse.json({ items });
  } catch (error) {
    return handleReviewApiError(error);
  }
}
