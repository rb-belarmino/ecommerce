import type { Metadata } from 'next';
import Link from 'next/link';
import { logger } from '@/shared/infrastructure/logger';
import { prisma } from '@/shared/infrastructure/prisma';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Status do Sistema (Healthcheck) | Loja Variável',
  description: 'Monitoramento em tempo real da aplicação e conectividade com o banco de dados.',
};

export default async function HealthcheckPage() {
  const checkedAt = new Date().toISOString();
  const startedAt = Date.now();
  let databaseStatus: 'up' | 'down' = 'up';

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    databaseStatus = 'down';
    logger.error('healthcheck_page.database_down', { error });
  }

  const latencyMs = Date.now() - startedAt;
  const isHealthy = databaseStatus === 'up';

  return (
    <div className="mx-auto max-w-[1080px] space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ebebeb] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.32px] text-[#6a6a6a]">
            Observabilidade
          </p>
          <h1 className="mt-1 text-[28px] font-bold leading-[1.4] text-[#222222]">
            Status do Sistema
          </h1>
          <p className="text-sm text-[#6a6a6a]">
            Verificação em tempo real da aplicação e do banco de dados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/healthcheck" className="btn-secondary-sm">
            Atualizar verificação
          </Link>
          <Link href="/api/health" className="btn-primary-sm">
            Ver JSON (/api/health)
          </Link>
        </div>
      </div>

      <section className="shadow-float flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className={`h-4 w-4 rounded-full ${
              isHealthy ? 'bg-[#222222]' : 'bg-[#c13515]'
            }`}
          />
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#6a6a6a]">
              Estado Geral
            </p>
            <h2 className="text-[21px] font-bold leading-[1.43] text-[#222222]">
              {isHealthy ? 'Operacional' : 'Degradado'}
            </h2>
          </div>
        </div>

        <span
          className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
            isHealthy
              ? 'bg-[#222222] text-[#ffffff]'
              : 'border border-[#c13515]/30 bg-[#fff5f5] text-[#c13515]'
          }`}
        >
          {isHealthy ? 'HTTP 200 · OK' : 'HTTP 503 · Degraded'}
        </span>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <p className="text-xs font-medium text-[#6a6a6a]">Aplicação Web</p>
          <p className="mt-1.5 text-xl font-bold text-[#222222]">Online</p>
          <p className="mt-1 text-xs text-[#6a6a6a]">Next.js App Router ativo</p>
        </div>

        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <p className="text-xs font-medium text-[#6a6a6a]">Banco de Dados (PostgreSQL)</p>
          <p
            className={`mt-1.5 text-xl font-bold ${
              isHealthy ? 'text-[#222222]' : 'text-[#c13515]'
            }`}
          >
            {isHealthy ? 'Conectado (up)' : 'Indisponível (down)'}
          </p>
          <p className="mt-1 text-xs text-[#6a6a6a]">Latência da consulta: {latencyMs} ms</p>
        </div>

        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <p className="text-xs font-medium text-[#6a6a6a]">Última Verificação</p>
          <p className="mt-1.5 font-mono text-sm font-semibold text-[#222222]">{checkedAt}</p>
          <p className="mt-1 text-xs text-[#6a6a6a]">Renderização dinâmica sem cache</p>
        </div>
      </section>

      <div className="flex items-center justify-between border-t border-[#ebebeb] pt-6 text-sm">
        <Link href="/" className="font-medium text-[#222222] hover:underline">
          &larr; Voltar para o catálogo
        </Link>
        <Link
          href="/admin"
          className="font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline"
        >
          Ir para o Painel Admin &rarr;
        </Link>
      </div>
    </div>
  );
}
