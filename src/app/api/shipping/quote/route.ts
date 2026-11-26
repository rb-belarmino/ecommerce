import { NextResponse } from 'next/server';
import { QuoteShippingUseCase } from '@/modules/shipping/application/quote-shipping.use-case';
import { handleShippingHttpError } from '@/modules/shipping/infrastructure/http-error';
import { createShippingDeps } from '@/modules/shipping/infrastructure/shipping-container';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { aggregator, itemLookup, originPostalCode } = createShippingDeps();
    const data = await new QuoteShippingUseCase(
      aggregator,
      itemLookup,
      originPostalCode,
    ).execute(body);
    return NextResponse.json({ data });
  } catch (error) {
    return handleShippingHttpError(error);
  }
}
