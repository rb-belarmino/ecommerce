import { createCouponsDeps } from '@/modules/coupons/infrastructure/coupons-container';
import { CouponsManager } from './coupons-manager';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  const { repository } = createCouponsDeps();
  const coupons = await repository.listAll();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Cupons Promocionais</h1>
        <p className="text-sm text-slate-600">
          Crie campanhas de desconto e acompanhe o número de resgates.
        </p>
      </div>
      <CouponsManager initialCoupons={coupons} />
    </div>
  );
}
