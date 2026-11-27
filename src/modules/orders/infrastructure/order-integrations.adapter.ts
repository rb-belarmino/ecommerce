import { GetCartUseCase } from '@/modules/cart/application/get-cart.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import { ValidateCouponUseCase } from '@/modules/coupons/application/validate-coupon.use-case';
import { createCouponsDeps } from '@/modules/coupons/infrastructure/coupons-container';
import { AddressesUseCase } from '@/modules/customers/application/addresses.use-case';
import { RegisterCustomerUseCase } from '@/modules/customers/application/register-customer.use-case';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { ConfirmReservationUseCase } from '@/modules/inventory/application/confirm-reservation.use-case';
import { RefundStockUseCase } from '@/modules/inventory/application/refund-stock.use-case';
import { ReleaseReservationUseCase } from '@/modules/inventory/application/release-reservation.use-case';
import { ReserveStockUseCase } from '@/modules/inventory/application/reserve-stock.use-case';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';
import { QuoteShippingUseCase } from '@/modules/shipping/application/quote-shipping.use-case';
import { createShippingDeps } from '@/modules/shipping/infrastructure/shipping-container';
import type {
  OrderAccountPort,
  OrderCartPort,
  OrderCouponPort,
  OrderShippingPort,
  OrderStockPort,
} from '../ports/order-integrations.port';

export class ModuleOrderCartAdapter implements OrderCartPort {
  async getActiveCart(owner: {
    customerId?: string | null;
    sessionToken?: string | null;
  }) {
    const { repository, variantLookup } = createCartDeps();
    return new GetCartUseCase(repository, variantLookup).execute(owner);
  }
}

export class ModuleOrderStockAdapter implements OrderStockPort {
  async reserve(
    referenceId: string,
    items: Array<{ variantId: string; quantity: number }>,
  ): Promise<void> {
    const { repository, cacheInvalidator } = createInventoryDeps();
    await new ReserveStockUseCase(repository, cacheInvalidator).execute({
      referenceId,
      items,
    });
  }

  async confirm(referenceId: string): Promise<void> {
    const { repository } = createInventoryDeps();
    await new ConfirmReservationUseCase(repository).execute(referenceId);
  }

  async release(referenceId: string): Promise<void> {
    const { repository, cacheInvalidator } = createInventoryDeps();
    await new ReleaseReservationUseCase(repository, cacheInvalidator).execute(referenceId);
  }

  async refund(referenceId: string, reason: string): Promise<void> {
    const { repository, cacheInvalidator } = createInventoryDeps();
    await new RefundStockUseCase(repository, cacheInvalidator).execute(referenceId, reason);
  }
}

export class ModuleOrderShippingAdapter implements OrderShippingPort {
  async quoteForItems(
    postalCode: string,
    items: Array<{ variantId: string; quantity: number }>,
  ) {
    const { aggregator, itemLookup, originPostalCode } = createShippingDeps();
    const res = await new QuoteShippingUseCase(
      aggregator,
      itemLookup,
      originPostalCode,
    ).execute({ postalCode, items });
    return res.quotes;
  }
}

export class ModuleOrderCouponAdapter implements OrderCouponPort {
  async validateCoupon(code: string, subtotalCents: number) {
    const { repository } = createCouponsDeps();
    return new ValidateCouponUseCase(repository).execute({ code, subtotalCents });
  }
}

export class ModuleOrderAccountAdapter implements OrderAccountPort {
  async findAddressForUser(addressId: string, userId: string) {
    const { repository } = createCustomersDeps();
    const addresses = await new AddressesUseCase(repository).list(userId);
    return addresses.find((a) => a.id === addressId) ?? null;
  }

  async registerGuestAccount(input: {
    name: string;
    email: string;
    phone: string | null;
    password: string;
    marketingOptIn: boolean;
  }) {
    const { repository, hasher } = createCustomersDeps();
    return new RegisterCustomerUseCase(repository, hasher).execute(input, null);
  }
}
