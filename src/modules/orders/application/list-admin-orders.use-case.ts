import type {
  ListAdminOrdersFilter,
  ListAdminOrdersResult,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

export class ListAdminOrdersUseCase {
  constructor(private readonly repository: OrderRepositoryPort) {}

  async execute(filter: ListAdminOrdersFilter): Promise<ListAdminOrdersResult> {
    return this.repository.listAdminOrders(filter);
  }
}
