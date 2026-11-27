import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/modules/customers/infrastructure/auth-session';
import { CreateReviewUseCase } from '@/modules/reviews/application/create-review.use-case';
import { ListProductReviewsUseCase } from '@/modules/reviews/application/list-product-reviews.use-case';
import { handleReviewApiError } from '@/modules/reviews/infrastructure/http-error';
import { createReviewsDeps } from '@/modules/reviews/infrastructure/reviews-container';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const { repository, productLookup } = createReviewsDeps();
    const summary = await new ListProductReviewsUseCase(repository, productLookup).execute(slug);
    return NextResponse.json(summary);
  } catch (error) {
    return handleReviewApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const session = await requireAuth();
    const { slug } = await context.params;
    const body = await request.json();

    const { repository, productLookup, userLookup, verifiedPurchase } = createReviewsDeps();
    const review = await new CreateReviewUseCase(
      repository,
      productLookup,
      userLookup,
      verifiedPurchase,
    ).execute({
      productSlug: slug,
      userId: session.userId,
      rawBody: body,
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    return handleReviewApiError(error);
  }
}
