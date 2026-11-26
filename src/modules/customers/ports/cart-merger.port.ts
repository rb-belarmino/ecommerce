export interface CartMergerPort {
  mergeGuestCartToCustomer(guestSessionToken: string | null, customerId: string): Promise<void>;
}
