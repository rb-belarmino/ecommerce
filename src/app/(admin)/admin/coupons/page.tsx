import { createCouponsDeps } from '@/modules/coupons/infrastructure/coupons-container';
import { CouponsManager } from './coupons-manager';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  const { repository } = createCouponsDeps();
  const coupons = await repository.listAll();

  return (
    <div className="space-y-6">
      <div className="border-b border-[#ebebeb] pb-4">
        <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
          Cupons Promocionais
        </h1>
        <p className="text-sm text-[#6a6a6a]">
          Crie campanhas de desconto e acompanhe o número de resgates.
        </p>
      </div>
      <CouponsManager initialCoupons={coupons} />
    </div>
  );
}
