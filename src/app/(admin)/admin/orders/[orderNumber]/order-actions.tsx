'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { OrderStatus } from '@/modules/orders/domain/entities';

export function AdminOrderActions({
  orderNumber,
  currentStatus,
  initialTrackingCode,
  initialRequiresManualRefund,
}: {
  orderNumber: string;
  currentStatus: OrderStatus;
  initialTrackingCode: string | null;
  initialRequiresManualRefund: boolean;
}) {
  const router = useRouter();
  const [trackingCode, setTrackingCode] = useState(initialTrackingCode ?? '');
  const [cancelReason, setCancelReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresManualRefund, setRequiresManualRefund] = useState(initialRequiresManualRefund);

  async function transition(targetStatus: OrderStatus, extra?: { trackingCode?: string; reason?: string }) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderNumber}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetStatus, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Não foi possível atualizar o status do pedido.');
        return;
      }
      if (data.requiresManualRefund) {
        setRequiresManualRefund(true);
      }
      router.refresh();
    } catch {
      setError('Falha de comunicação ao atualizar pedido.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">Ações Operacionais</h2>

      {requiresManualRefund && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Atenção — Estorno Financeiro:</strong> Este pedido possuía pagamento aprovado.
          O estoque foi devolvido, mas lembre-se de processar ou confirmar o estorno no painel do
          Mercado Pago.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {currentStatus === 'PAID' && (
          <button
            type="button"
            disabled={loading}
            onClick={() => transition('PREPARING')}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-60"
          >
            Iniciar Separação (PREPARING)
          </button>
        )}

        {currentStatus === 'PREPARING' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Código de rastreio (ex: BR123456789BR)"
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => transition('SHIPPED', { trackingCode })}
              className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60"
            >
              Marcar como Enviado (SHIPPED)
            </button>
          </div>
        )}

        {currentStatus === 'SHIPPED' && (
          <button
            type="button"
            disabled={loading}
            onClick={() => transition('DELIVERED')}
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-60"
          >
            Confirmar Entrega (DELIVERED)
          </button>
        )}

        {(currentStatus === 'PENDING_PAYMENT' ||
          currentStatus === 'PAID' ||
          currentStatus === 'PREPARING') && (
          <div className="flex flex-wrap items-center gap-2 border-l border-slate-200 pl-3">
            <input
              type="text"
              placeholder="Motivo do cancelamento"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-56 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => transition('CANCELLED', { reason: cancelReason })}
              className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
            >
              Cancelar Pedido
            </button>
          </div>
        )}

        {(currentStatus === 'DELIVERED' || currentStatus === 'CANCELLED') && (
          <p className="text-sm text-slate-500">
            Este pedido está em estado final ({currentStatus}) e não possui novas transições.
          </p>
        )}
      </div>
    </div>
  );
}
