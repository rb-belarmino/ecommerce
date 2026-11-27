import type { CartSummary } from '@/modules/cart/domain/entities';
import type { AppliedCouponResult } from '@/modules/coupons/domain/entities';
import type { CustomerAddress, CustomerUser } from '@/modules/customers/domain/entities';
import type { ShippingQuote } from '@/modules/shipping/domain/entities';

export interface OrderCartPort {
  getActiveCart(owner: {
    customerId?: string | null;
    sessionToken?: string | null;
  }): Promise<CartSummary>;
}

export interface OrderStockPort {
  reserve(
    referenceId: string,
    items: Array<{ variantId: string; quantity: number }>,
  ): Promise<void>;
  confirm(referenceId: string): Promise<void>;
  release(referenceId: string): Promise<void>;
  refund(referenceId: string, reason: string): Promise<void>;
}

export interface OrderShippingPort {
  quoteForItems(
    postalCode: string,
    items: Array<{ variantId: string; quantity: number }>,
  ): Promise<ShippingQuote[]>;
}

export interface OrderCouponPort {
  validateCoupon(code: string, subtotalCents: number): Promise<AppliedCouponResult>;
}

export interface OrderAccountPort {
  findAddressForUser(addressId: string, userId: string): Promise<CustomerAddress | null>;
  registerGuestAccount(input: {
    name: string;
    email: string;
    phone: string | null;
    password: string;
    marketingOptIn: boolean;
  }): Promise<CustomerUser>;
}
