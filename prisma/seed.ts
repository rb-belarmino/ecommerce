import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { buildCombinationKey } from '../src/modules/catalog/domain/variant-matrix';
import { ScryptPasswordHasherAdapter } from '../src/modules/customers/infrastructure/scrypt-password-hasher.adapter';

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DIRECT_URL or DATABASE_URL environment variable is not set.');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const roupas = await prisma.category.upsert({
    where: { slug: 'roupas' },
    update: {},
    create: { name: 'Roupas', slug: 'roupas', description: 'Vestuário geral' },
  });

  const camisetas = await prisma.category.upsert({
    where: { slug: 'camisetas' },
    update: {},
    create: {
      name: 'Camisetas',
      slug: 'camisetas',
      description: 'Camisetas básicas e estampadas',
      parentId: roupas.id,
    },
  });

  const acessorios = await prisma.category.upsert({
    where: { slug: 'acessorios' },
    update: {},
    create: { name: 'Acessórios', slug: 'acessorios', description: 'Canecas e acessórios' },
  });

  const corAttr = await prisma.attribute.upsert({
    where: { slug: 'cor' },
    update: {},
    create: {
      name: 'Cor',
      slug: 'cor',
      displayType: 'COLOR_SWATCH',
      values: {
        create: [
          { value: 'Azul', slug: 'azul', colorHex: '#1E40AF' },
          { value: 'Preto', slug: 'preto', colorHex: '#111827' },
        ],
      },
    },
    include: { values: true },
  });

  const tamAttr = await prisma.attribute.upsert({
    where: { slug: 'tamanho' },
    update: {},
    create: {
      name: 'Tamanho',
      slug: 'tamanho',
      displayType: 'TEXT',
      values: {
        create: [
          { value: 'P', slug: 'p' },
          { value: 'M', slug: 'm' },
          { value: 'G', slug: 'g' },
        ],
      },
    },
    include: { values: true },
  });

  const azul = corAttr.values.find((v) => v.slug === 'azul')!;
  const preto = corAttr.values.find((v) => v.slug === 'preto')!;
  const tamP = tamAttr.values.find((v) => v.slug === 'p')!;
  const tamM = tamAttr.values.find((v) => v.slug === 'm')!;

  const existingCamiseta = await prisma.product.findUnique({
    where: { slug: 'camiseta-basica-algodao' },
  });

  if (!existingCamiseta) {
    await prisma.product.create({
      data: {
        title: 'Camiseta Básica Algodão',
        slug: 'camiseta-basica-algodao',
        description: 'Camiseta 100% algodão penteado com corte confortável.',
        status: 'ACTIVE',
        categoryId: camisetas.id,
        images: {
          create: [
            {
              url: 'https://placehold.co/600x600/e2e8f0/1e293b?text=Camiseta+Algodao',
              altText: 'Camiseta Básica Algodão',
              sortOrder: 0,
              isPrimary: true,
            },
          ],
        },
        variants: {
          create: [
            {
              sku: 'CAM-AZU-P',
              combinationKey: buildCombinationKey([azul.id, tamP.id]),
              priceCents: 8990,
              promoPriceCents: 7990,
              weightGrams: 200,
              heightCm: 4,
              widthCm: 25,
              lengthCm: 30,
              isActive: true,
              attributeValues: {
                create: [{ attributeValueId: azul.id }, { attributeValueId: tamP.id }],
              },
            },
            {
              sku: 'CAM-AZU-M',
              combinationKey: buildCombinationKey([azul.id, tamM.id]),
              priceCents: 8990,
              weightGrams: 220,
              heightCm: 4,
              widthCm: 26,
              lengthCm: 32,
              isActive: true,
              attributeValues: {
                create: [{ attributeValueId: azul.id }, { attributeValueId: tamM.id }],
              },
            },
            {
              sku: 'CAM-PRT-P',
              combinationKey: buildCombinationKey([preto.id, tamP.id]),
              priceCents: 9490,
              weightGrams: 200,
              heightCm: 4,
              widthCm: 25,
              lengthCm: 30,
              isActive: false,
              attributeValues: {
                create: [{ attributeValueId: preto.id }, { attributeValueId: tamP.id }],
              },
            },
            {
              sku: 'CAM-PRT-M',
              combinationKey: buildCombinationKey([preto.id, tamM.id]),
              priceCents: 9490,
              weightGrams: 220,
              heightCm: 4,
              widthCm: 26,
              lengthCm: 32,
              isActive: true,
              attributeValues: {
                create: [{ attributeValueId: preto.id }, { attributeValueId: tamM.id }],
              },
            },
          ],
        },
      },
    });
  }

  const existingCaneca = await prisma.product.findUnique({
    where: { slug: 'caneca-ceramica-350ml' },
  });

  if (!existingCaneca) {
    await prisma.product.create({
      data: {
        title: 'Caneca Cerâmica 350ml',
        slug: 'caneca-ceramica-350ml',
        description: 'Caneca minimalista de cerâmica resistente.',
        status: 'ACTIVE',
        categoryId: acessorios.id,
        images: {
          create: [
            {
              url: 'https://placehold.co/600x600/f1f5f9/0f172a?text=Caneca+350ml',
              altText: 'Caneca Cerâmica 350ml',
              sortOrder: 0,
              isPrimary: true,
            },
          ],
        },
        variants: {
          create: [
            {
              sku: 'CAN-CER-350',
              combinationKey: buildCombinationKey([]),
              priceCents: 4990,
              weightGrams: 380,
              heightCm: 10,
              widthCm: 12,
              lengthCm: 12,
              isActive: true,
            },
          ],
        },
      },
    });
  }

  const variants = await prisma.productVariant.findMany({
    select: { id: true, sku: true },
  });

  const stockDefaults: Record<string, { onHand: number; lowStockThreshold: number | null }> = {
    'CAM-AZU-P': { onHand: 3, lowStockThreshold: 5 },
    'CAM-AZU-M': { onHand: 20, lowStockThreshold: 5 },
    'CAM-PRT-P': { onHand: 0, lowStockThreshold: 5 },
    'CAM-PRT-M': { onHand: 10, lowStockThreshold: 5 },
    'CAN-CER-350': { onHand: 15, lowStockThreshold: 3 },
  };

  for (const v of variants) {
    const cfg = stockDefaults[v.sku] ?? { onHand: 10, lowStockThreshold: 3 };
    await prisma.stockItem.upsert({
      where: { variantId: v.id },
      update: {},
      create: {
        variantId: v.id,
        onHand: cfg.onHand,
        reserved: 0,
        lowStockThreshold: cfg.lowStockThreshold,
      },
    });
  }

  const hasher = new ScryptPasswordHasherAdapter();
  const adminHash = await hasher.hash('Admin1234!');
  const customerHash = await hasher.hash('Cliente1234!');

  await prisma.user.upsert({
    where: { email: 'admin@lojavariavel.com' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@lojavariavel.com',
      passwordHash: adminHash,
      role: 'ADMIN',
      marketingOptIn: false,
    },
  });

  await prisma.user.upsert({
    where: { email: 'cliente@lojavariavel.com' },
    update: {},
    create: {
      name: 'Cliente Exemplo',
      email: 'cliente@lojavariavel.com',
      passwordHash: customerHash,
      phone: '11999999999',
      role: 'CUSTOMER',
      marketingOptIn: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'BEMVINDO10' },
    update: {},
    create: {
      code: 'BEMVINDO10',
      type: 'PERCENTAGE',
      value: 10,
      minOrderCents: 5000,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'DESCONTO20' },
    update: {},
    create: {
      code: 'DESCONTO20',
      type: 'FIXED',
      value: 2000,
      minOrderCents: 8000,
      maxUses: 100,
      isActive: true,
    },
  });

  console.log('Seed concluído com sucesso.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
