import { redirect } from 'next/navigation';
import { AddressesUseCase } from '@/modules/customers/application/addresses.use-case';
import { ProfileUseCase } from '@/modules/customers/application/profile.use-case';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { ListCustomerOrdersUseCase } from '@/modules/orders/application/list-customer-orders.use-case';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';
import { AccountView } from './account-view';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const session = await getSessionUser();
  if (!session) {
    redirect('/login');
  }

  const { repository } = createCustomersDeps();
  const { repository: orderRepository } = createOrdersDeps();
  const [user, addresses, orders] = await Promise.all([
    new ProfileUseCase(repository).getProfile(session.userId),
    new AddressesUseCase(repository).list(session.userId),
    new ListCustomerOrdersUseCase(orderRepository).execute(session.userId),
  ]);

  return <AccountView initialUser={user} initialAddresses={addresses} initialOrders={orders} />;
}
