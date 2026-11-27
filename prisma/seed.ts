import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { buildCombinationKey } from '../src/modules/catalog/domain/variant-matrix'
import { ScryptPasswordHasherAdapter } from '../src/modules/customers/infrastructure/scrypt-password-hasher.adapter'

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('DIRECT_URL or DATABASE_URL environment variable is not set.')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function ensureAttributeValue(
  attributeId: string,
  value: string,
  slug: string,
  colorHex?: string
) {
  return prisma.attributeValue.upsert({
    where: { attributeId_slug: { attributeId, slug } },
    update: { value, colorHex: colorHex ?? null },
    create: { attributeId, value, slug, colorHex: colorHex ?? null }
  })
}

async function main() {
  // 1. Categorias
  const roupas = await prisma.category.upsert({
    where: { slug: 'roupas' },
    update: {},
    create: { name: 'Roupas', slug: 'roupas', description: 'Vestuário geral' }
  })

  const camisetas = await prisma.category.upsert({
    where: { slug: 'camisetas' },
    update: {},
    create: {
      name: 'Camisetas',
      slug: 'camisetas',
      description: 'Camisetas básicas e estampadas',
      parentId: roupas.id
    }
  })

  const moletons = await prisma.category.upsert({
    where: { slug: 'moletons' },
    update: {},
    create: {
      name: 'Moletons',
      slug: 'moletons',
      description: 'Moletons canguru e casacos',
      parentId: roupas.id
    }
  })

  const acessorios = await prisma.category.upsert({
    where: { slug: 'acessorios' },
    update: {},
    create: {
      name: 'Acessórios',
      slug: 'acessorios',
      description: 'Bonés, ecobags e itens do dia a dia'
    }
  })

  const casa = await prisma.category.upsert({
    where: { slug: 'casa-lifestyle' },
    update: {},
    create: {
      name: 'Casa & Lifestyle',
      slug: 'casa-lifestyle',
      description: 'Canecas, garrafas térmicas e papelaria'
    }
  })

  // 2. Atributos e Valores
  const corAttr = await prisma.attribute.upsert({
    where: { slug: 'cor' },
    update: {},
    create: { name: 'Cor', slug: 'cor', displayType: 'COLOR_SWATCH' }
  })

  const tamAttr = await prisma.attribute.upsert({
    where: { slug: 'tamanho' },
    update: {},
    create: { name: 'Tamanho', slug: 'tamanho', displayType: 'TEXT' }
  })

  const capAttr = await prisma.attribute.upsert({
    where: { slug: 'capacidade' },
    update: {},
    create: { name: 'Capacidade', slug: 'capacidade', displayType: 'TEXT' }
  })

  const azul = await ensureAttributeValue(corAttr.id, 'Azul', 'azul', '#1E40AF')
  const preto = await ensureAttributeValue(
    corAttr.id,
    'Preto',
    'preto',
    '#222222'
  )
  const terracota = await ensureAttributeValue(
    corAttr.id,
    'Terracota',
    'terracota',
    '#C2410C'
  )
  const offWhite = await ensureAttributeValue(
    corAttr.id,
    'Off-White',
    'off-white',
    '#F5F5F4'
  )
  const oliva = await ensureAttributeValue(
    corAttr.id,
    'Verde Oliva',
    'verde-oliva',
    '#3F6212'
  )
  const inox = await ensureAttributeValue(corAttr.id, 'Inox', 'inox', '#D4D4D8')

  const tamP = await ensureAttributeValue(tamAttr.id, 'P', 'p')
  const tamM = await ensureAttributeValue(tamAttr.id, 'M', 'm')
  const tamG = await ensureAttributeValue(tamAttr.id, 'G', 'g')
  const tamGG = await ensureAttributeValue(tamAttr.id, 'GG', 'gg')

  const cap350 = await ensureAttributeValue(capAttr.id, '350ml', '350ml')
  const cap500 = await ensureAttributeValue(capAttr.id, '500ml', '500ml')

  // 3. Produtos
  const existingCamiseta = await prisma.product.findUnique({
    where: { slug: 'camiseta-basica-algodao' },
    include: { images: true, variants: true }
  })

  if (!existingCamiseta) {
    await prisma.product.create({
      data: {
        title: 'Camiseta Básica Algodão',
        slug: 'camiseta-basica-algodao',
        description:
          'Camiseta 100% algodão penteado fio 30.1 com toque macio, costura reforçada e caimento confortável para o dia a dia.',
        status: 'ACTIVE',
        categoryId: camisetas.id,
        images: {
          create: [
            {
              url: '/images/products/camiseta-azul.svg',
              altText: 'Camiseta Básica Algodão Azul',
              sortOrder: 0,
              isPrimary: true
            },
            {
              url: '/images/products/camiseta-preta.svg',
              altText: 'Camiseta Básica Algodão Preta',
              sortOrder: 1,
              isPrimary: false
            },
            {
              url: '/images/products/camiseta-terracota.svg',
              altText: 'Camiseta Básica Algodão Terracota',
              sortOrder: 2,
              isPrimary: false
            }
          ]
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
                create: [
                  { attributeValueId: azul.id },
                  { attributeValueId: tamP.id }
                ]
              }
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
                create: [
                  { attributeValueId: azul.id },
                  { attributeValueId: tamM.id }
                ]
              }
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
                create: [
                  { attributeValueId: preto.id },
                  { attributeValueId: tamP.id }
                ]
              }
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
                create: [
                  { attributeValueId: preto.id },
                  { attributeValueId: tamM.id }
                ]
              }
            },
            {
              sku: 'CAM-TER-G',
              combinationKey: buildCombinationKey([terracota.id, tamG.id]),
              priceCents: 9490,
              promoPriceCents: 8490,
              weightGrams: 240,
              heightCm: 4,
              widthCm: 27,
              lengthCm: 33,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: terracota.id },
                  { attributeValueId: tamG.id }
                ]
              }
            }
          ]
        }
      }
    })
  } else if (
    existingCamiseta.images.some(img => img.url.includes('placehold.co'))
  ) {
    await prisma.productImage.deleteMany({
      where: { productId: existingCamiseta.id, variantId: null }
    })
    await prisma.productImage.createMany({
      data: [
        {
          productId: existingCamiseta.id,
          url: '/images/products/camiseta-azul.svg',
          altText: 'Camiseta Básica Algodão Azul',
          sortOrder: 0,
          isPrimary: true
        },
        {
          productId: existingCamiseta.id,
          url: '/images/products/camiseta-preta.svg',
          altText: 'Camiseta Básica Algodão Preta',
          sortOrder: 1,
          isPrimary: false
        },
        {
          productId: existingCamiseta.id,
          url: '/images/products/camiseta-terracota.svg',
          altText: 'Camiseta Básica Algodão Terracota',
          sortOrder: 2,
          isPrimary: false
        }
      ]
    })
  }

  const existingCaneca = await prisma.product.findUnique({
    where: { slug: 'caneca-ceramica-350ml' },
    include: { images: true }
  })

  if (!existingCaneca) {
    await prisma.product.create({
      data: {
        title: 'Caneca Cerâmica Minimalista',
        slug: 'caneca-ceramica-350ml',
        description:
          'Caneca minimalista de cerâmica de alta resistência térmica. Ideal para café, chá e bebidas quentes.',
        status: 'ACTIVE',
        categoryId: casa.id,
        images: {
          create: [
            {
              url: '/images/products/caneca-offwhite.svg',
              altText: 'Caneca Cerâmica Off-White',
              sortOrder: 0,
              isPrimary: true
            },
            {
              url: '/images/products/caneca-preta.svg',
              altText: 'Caneca Cerâmica Preta',
              sortOrder: 1,
              isPrimary: false
            }
          ]
        },
        variants: {
          create: [
            {
              sku: 'CAN-CER-350',
              combinationKey: buildCombinationKey([offWhite.id, cap350.id]),
              priceCents: 4990,
              weightGrams: 380,
              heightCm: 10,
              widthCm: 12,
              lengthCm: 12,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: offWhite.id },
                  { attributeValueId: cap350.id }
                ]
              }
            },
            {
              sku: 'CAN-PRT-350',
              combinationKey: buildCombinationKey([preto.id, cap350.id]),
              priceCents: 5490,
              weightGrams: 380,
              heightCm: 10,
              widthCm: 12,
              lengthCm: 12,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: preto.id },
                  { attributeValueId: cap350.id }
                ]
              }
            }
          ]
        }
      }
    })
  } else if (
    existingCaneca.images.some(img => img.url.includes('placehold.co'))
  ) {
    await prisma.productImage.deleteMany({
      where: { productId: existingCaneca.id, variantId: null }
    })
    await prisma.productImage.createMany({
      data: [
        {
          productId: existingCaneca.id,
          url: '/images/products/caneca-offwhite.svg',
          altText: 'Caneca Cerâmica Off-White',
          sortOrder: 0,
          isPrimary: true
        },
        {
          productId: existingCaneca.id,
          url: '/images/products/caneca-preta.svg',
          altText: 'Caneca Cerâmica Preta',
          sortOrder: 1,
          isPrimary: false
        }
      ]
    })
  }

  const existingMoletom = await prisma.product.findUnique({
    where: { slug: 'moletom-canguru-premium' }
  })

  if (!existingMoletom) {
    await prisma.product.create({
      data: {
        title: 'Moletom Canguru Premium',
        slug: 'moletom-canguru-premium',
        description:
          'Moletom peluciado 3 cabos com capuz estruturado, bolso canguru e punhos em ribana canelada.',
        status: 'ACTIVE',
        categoryId: moletons.id,
        images: {
          create: [
            {
              url: '/images/products/moletom-preto.svg',
              altText: 'Moletom Canguru Preto',
              sortOrder: 0,
              isPrimary: true
            },
            {
              url: '/images/products/moletom-oliva.svg',
              altText: 'Moletom Canguru Verde Oliva',
              sortOrder: 1,
              isPrimary: false
            }
          ]
        },
        variants: {
          create: [
            {
              sku: 'MOL-PRT-M',
              combinationKey: buildCombinationKey([preto.id, tamM.id]),
              priceCents: 21990,
              promoPriceCents: 18990,
              weightGrams: 650,
              heightCm: 8,
              widthCm: 32,
              lengthCm: 38,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: preto.id },
                  { attributeValueId: tamM.id }
                ]
              }
            },
            {
              sku: 'MOL-PRT-G',
              combinationKey: buildCombinationKey([preto.id, tamG.id]),
              priceCents: 21990,
              promoPriceCents: 18990,
              weightGrams: 680,
              heightCm: 8,
              widthCm: 34,
              lengthCm: 40,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: preto.id },
                  { attributeValueId: tamG.id }
                ]
              }
            },
            {
              sku: 'MOL-OLV-G',
              combinationKey: buildCombinationKey([oliva.id, tamG.id]),
              priceCents: 22990,
              weightGrams: 680,
              heightCm: 8,
              widthCm: 34,
              lengthCm: 40,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: oliva.id },
                  { attributeValueId: tamG.id }
                ]
              }
            },
            {
              sku: 'MOL-OLV-GG',
              combinationKey: buildCombinationKey([oliva.id, tamGG.id]),
              priceCents: 22990,
              weightGrams: 720,
              heightCm: 8,
              widthCm: 36,
              lengthCm: 42,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: oliva.id },
                  { attributeValueId: tamGG.id }
                ]
              }
            }
          ]
        }
      }
    })
  }

  const existingGarrafa = await prisma.product.findUnique({
    where: { slug: 'garrafa-termica-inox' }
  })

  if (!existingGarrafa) {
    await prisma.product.create({
      data: {
        title: 'Garrafa Térmica Inox Parede Dupla',
        slug: 'garrafa-termica-inox',
        description:
          'Mantém bebidas geladas por até 24h e quentes por até 12h. Vedação hermética livre de BPA.',
        status: 'ACTIVE',
        categoryId: casa.id,
        images: {
          create: [
            {
              url: '/images/products/garrafa-inox.svg',
              altText: 'Garrafa Térmica Inox',
              sortOrder: 0,
              isPrimary: true
            },
            {
              url: '/images/products/garrafa-preta.svg',
              altText: 'Garrafa Térmica Preta Fosca',
              sortOrder: 1,
              isPrimary: false
            }
          ]
        },
        variants: {
          create: [
            {
              sku: 'GAR-INX-500',
              combinationKey: buildCombinationKey([inox.id, cap500.id]),
              priceCents: 11990,
              weightGrams: 340,
              heightCm: 26,
              widthCm: 8,
              lengthCm: 8,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: inox.id },
                  { attributeValueId: cap500.id }
                ]
              }
            },
            {
              sku: 'GAR-PRT-500',
              combinationKey: buildCombinationKey([preto.id, cap500.id]),
              priceCents: 12990,
              promoPriceCents: 10990,
              weightGrams: 340,
              heightCm: 26,
              widthCm: 8,
              lengthCm: 8,
              isActive: true,
              attributeValues: {
                create: [
                  { attributeValueId: preto.id },
                  { attributeValueId: cap500.id }
                ]
              }
            }
          ]
        }
      }
    })
  }

  const existingEcobag = await prisma.product.findUnique({
    where: { slug: 'ecobag-algodao-cru' }
  })

  if (!existingEcobag) {
    await prisma.product.create({
      data: {
        title: 'Ecobag Algodão Cru Reforçada',
        slug: 'ecobag-algodao-cru',
        description:
          'Sacola ecológica em lona de algodão cru 280g/m² com alças largas e bolso interno.',
        status: 'ACTIVE',
        categoryId: acessorios.id,
        images: {
          create: [
            {
              url: '/images/products/ecobag-cru.svg',
              altText: 'Ecobag Algodão Cru',
              sortOrder: 0,
              isPrimary: true
            }
          ]
        },
        variants: {
          create: [
            {
              sku: 'ECO-CRU-UN',
              combinationKey: buildCombinationKey([]),
              priceCents: 5990,
              weightGrams: 180,
              heightCm: 3,
              widthCm: 35,
              lengthCm: 40,
              isActive: true
            }
          ]
        }
      }
    })
  }

  const existingBone = await prisma.product.findUnique({
    where: { slug: 'bone-dad-hat-sarja' }
  })

  if (!existingBone) {
    await prisma.product.create({
      data: {
        title: 'Boné Dad Hat Sarja Lavada',
        slug: 'bone-dad-hat-sarja',
        description:
          'Boné aba curva em sarja 100% algodão com fecho ajustável traseiro.',
        status: 'ACTIVE',
        categoryId: acessorios.id,
        images: {
          create: [
            {
              url: '/images/products/bone-preto.svg',
              altText: 'Boné Dad Hat Preto',
              sortOrder: 0,
              isPrimary: true
            },
            {
              url: '/images/products/bone-azul.svg',
              altText: 'Boné Dad Hat Azul',
              sortOrder: 1,
              isPrimary: false
            }
          ]
        },
        variants: {
          create: [
            {
              sku: 'BON-PRT-UN',
              combinationKey: buildCombinationKey([preto.id]),
              priceCents: 7990,
              weightGrams: 120,
              heightCm: 12,
              widthCm: 20,
              lengthCm: 22,
              isActive: true,
              attributeValues: { create: [{ attributeValueId: preto.id }] }
            },
            {
              sku: 'BON-AZU-UN',
              combinationKey: buildCombinationKey([azul.id]),
              priceCents: 7990,
              weightGrams: 120,
              heightCm: 12,
              widthCm: 20,
              lengthCm: 22,
              isActive: true,
              attributeValues: { create: [{ attributeValueId: azul.id }] }
            }
          ]
        }
      }
    })
  }

  const existingCaderno = await prisma.product.findUnique({
    where: { slug: 'caderno-capa-dura-pontilhado' }
  })

  if (!existingCaderno) {
    await prisma.product.create({
      data: {
        title: 'Caderno Capa Dura Pontilhado A5',
        slug: 'caderno-capa-dura-pontilhado',
        description:
          'Caderno A5 com 160 páginas em papel pólen 90g/m², elástico de fechamento e fita marcadora.',
        status: 'DRAFT',
        categoryId: casa.id,
        images: {
          create: [
            {
              url: '/images/products/caderno-pontilhado.svg',
              altText: 'Caderno Capa Dura Pontilhado',
              sortOrder: 0,
              isPrimary: true
            }
          ]
        },
        variants: {
          create: [
            {
              sku: 'CAD-A5-PRT',
              combinationKey: buildCombinationKey([]),
              priceCents: 6490,
              weightGrams: 290,
              heightCm: 2,
              widthCm: 15,
              lengthCm: 21,
              isActive: true
            }
          ]
        }
      }
    })
  }

  // 4. Estoque para todas as variantes
  const variants = await prisma.productVariant.findMany({
    select: { id: true, sku: true }
  })

  const stockDefaults: Record<
    string,
    { onHand: number; lowStockThreshold: number | null }
  > = {
    'CAM-AZU-P': { onHand: 3, lowStockThreshold: 5 },
    'CAM-AZU-M': { onHand: 20, lowStockThreshold: 5 },
    'CAM-PRT-P': { onHand: 0, lowStockThreshold: 5 },
    'CAM-PRT-M': { onHand: 10, lowStockThreshold: 5 },
    'CAM-TER-G': { onHand: 12, lowStockThreshold: 5 },
    'CAN-CER-350': { onHand: 15, lowStockThreshold: 3 },
    'CAN-PRT-350': { onHand: 8, lowStockThreshold: 3 },
    'MOL-PRT-M': { onHand: 7, lowStockThreshold: 3 },
    'MOL-PRT-G': { onHand: 2, lowStockThreshold: 3 },
    'MOL-OLV-G': { onHand: 9, lowStockThreshold: 3 },
    'MOL-OLV-GG': { onHand: 4, lowStockThreshold: 3 },
    'GAR-INX-500': { onHand: 14, lowStockThreshold: 4 },
    'GAR-PRT-500': { onHand: 18, lowStockThreshold: 4 },
    'ECO-CRU-UN': { onHand: 30, lowStockThreshold: 5 },
    'BON-PRT-UN': { onHand: 11, lowStockThreshold: 3 },
    'BON-AZU-UN': { onHand: 1, lowStockThreshold: 3 },
    'CAD-A5-PRT': { onHand: 25, lowStockThreshold: 5 }
  }

  for (const v of variants) {
    const cfg = stockDefaults[v.sku] ?? { onHand: 10, lowStockThreshold: 3 }
    await prisma.stockItem.upsert({
      where: { variantId: v.id },
      update: {},
      create: {
        variantId: v.id,
        onHand: cfg.onHand,
        reserved: 0,
        lowStockThreshold: cfg.lowStockThreshold
      }
    })
  }

  // 5. Usuários & Endereços
  const hasher = new ScryptPasswordHasherAdapter()
  const adminHash = await hasher.hash('Admin1234!')
  const customerHash = await hasher.hash('Cliente1234!')

  await prisma.user.upsert({
    where: { email: 'admin@lojavariavel.com' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@lojavariavel.com',
      passwordHash: adminHash,
      role: 'ADMIN',
      marketingOptIn: false
    }
  })

  const customer = await prisma.user.upsert({
    where: { email: 'cliente@lojavariavel.com' },
    update: {},
    create: {
      name: 'Cliente Exemplo',
      email: 'cliente@lojavariavel.com',
      passwordHash: customerHash,
      phone: '11999999999',
      role: 'CUSTOMER',
      marketingOptIn: true
    }
  })

  const existingAddresses = await prisma.address.count({
    where: { userId: customer.id }
  })
  if (existingAddresses === 0) {
    await prisma.address.createMany({
      data: [
        {
          userId: customer.id,
          label: 'Casa',
          recipientName: 'Cliente Exemplo',
          postalCode: '01310100',
          street: 'Avenida Paulista',
          number: '1578',
          complement: 'Apto 42',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'SP',
          isDefault: true
        },
        {
          userId: customer.id,
          label: 'Trabalho',
          recipientName: 'Cliente Exemplo',
          postalCode: '04543011',
          street: 'Av. Presidente Juscelino Kubitschek',
          number: '2041',
          neighborhood: 'Vila Nova Conceição',
          city: 'São Paulo',
          state: 'SP',
          isDefault: false
        }
      ]
    })
  }

  // 6. Cupons
  await prisma.coupon.upsert({
    where: { code: 'BEMVINDO10' },
    update: {},
    create: {
      code: 'BEMVINDO10',
      type: 'PERCENTAGE',
      value: 10,
      minOrderCents: 5000,
      isActive: true
    }
  })

  await prisma.coupon.upsert({
    where: { code: 'DESCONTO20' },
    update: {},
    create: {
      code: 'DESCONTO20',
      type: 'FIXED',
      value: 2000,
      minOrderCents: 8000,
      maxUses: 100,
      isActive: true
    }
  })

  await prisma.coupon.upsert({
    where: { code: 'FRETEFREE15' },
    update: {},
    create: {
      code: 'FRETEFREE15',
      type: 'FIXED',
      value: 1500,
      maxUses: 50,
      isActive: true
    }
  })

  // 7. Pedidos de exemplo (para testar Admin, Dashboard e Minha Conta)
  const camVariant = variants.find(v => v.sku === 'CAM-AZU-M')
  const molVariant = variants.find(v => v.sku === 'MOL-PRT-M')
  const garVariant = variants.find(v => v.sku === 'GAR-PRT-500')

  if (camVariant && molVariant && garVariant) {
    await prisma.order.upsert({
      where: { orderNumber: 'ORD-MOCK-0001' },
      update: {},
      create: {
        orderNumber: 'ORD-MOCK-0001',
        userId: customer.id,
        guestAccessToken: 'mock-token-0001',
        guestName: customer.name,
        guestEmail: customer.email,
        guestPhone: customer.phone,
        status: 'DELIVERED',
        subtotalCents: 26980,
        shippingCents: 1890,
        discountCents: 2698,
        totalCents: 26172,
        couponCode: 'BEMVINDO10',
        shippingProvider: 'CORREIOS_SIMULADO',
        shippingService: 'SEDEX',
        shippingDeliveryDays: 2,
        trackingCode: 'BR123456789BR',
        shippingRecipientName: 'Cliente Exemplo',
        shippingPostalCode: '01310100',
        shippingStreet: 'Avenida Paulista',
        shippingNumber: '1578',
        shippingNeighborhood: 'Bela Vista',
        shippingCity: 'São Paulo',
        shippingState: 'SP',
        items: {
          create: [
            {
              variantId: camVariant.id,
              sku: 'CAM-AZU-M',
              productTitle: 'Camiseta Básica Algodão',
              attributesSummary: 'Cor: Azul · Tamanho: M',
              unitPriceCents: 8990,
              quantity: 1,
              lineTotalCents: 8990
            },
            {
              variantId: molVariant.id,
              sku: 'MOL-PRT-M',
              productTitle: 'Moletom Canguru Premium',
              attributesSummary: 'Cor: Preto · Tamanho: M',
              unitPriceCents: 18990,
              quantity: 1,
              lineTotalCents: 18990
            }
          ]
        },
        payments: {
          create: [
            {
              provider: 'MERCADOPAGO_MOCK',
              method: 'PIX',
              externalPaymentId: 'mp-mock-pix-0001',
              status: 'APPROVED',
              amountCents: 26172
            }
          ]
        }
      }
    })

    await prisma.order.upsert({
      where: { orderNumber: 'ORD-MOCK-0002' },
      update: {},
      create: {
        orderNumber: 'ORD-MOCK-0002',
        userId: customer.id,
        guestAccessToken: 'mock-token-0002',
        guestName: customer.name,
        guestEmail: customer.email,
        status: 'PAID',
        subtotalCents: 10990,
        shippingCents: 1490,
        discountCents: 0,
        totalCents: 12480,
        shippingProvider: 'CORREIOS_SIMULADO',
        shippingService: 'PAC',
        shippingDeliveryDays: 5,
        shippingRecipientName: 'Cliente Exemplo',
        shippingPostalCode: '01310100',
        shippingStreet: 'Avenida Paulista',
        shippingNumber: '1578',
        shippingNeighborhood: 'Bela Vista',
        shippingCity: 'São Paulo',
        shippingState: 'SP',
        items: {
          create: [
            {
              variantId: garVariant.id,
              sku: 'GAR-PRT-500',
              productTitle: 'Garrafa Térmica Inox Parede Dupla',
              attributesSummary: 'Cor: Preto · Capacidade: 500ml',
              unitPriceCents: 10990,
              quantity: 1,
              lineTotalCents: 10990
            }
          ]
        },
        payments: {
          create: [
            {
              provider: 'MERCADOPAGO_MOCK',
              method: 'CHECKOUT_PRO',
              externalPaymentId: 'mp-mock-cp-0002',
              status: 'APPROVED',
              amountCents: 12480
            }
          ]
        }
      }
    })
  }

  // 8. Avaliações de exemplo
  const camisetaProduct = await prisma.product.findUnique({
    where: { slug: 'camiseta-basica-algodao' }
  })
  const moletomProduct = await prisma.product.findUnique({
    where: { slug: 'moletom-canguru-premium' }
  })
  const garrafaProduct = await prisma.product.findUnique({
    where: { slug: 'garrafa-termica-inox' }
  })

  if (camisetaProduct) {
    await prisma.productReview.upsert({
      where: {
        productId_userId: { productId: camisetaProduct.id, userId: customer.id }
      },
      update: {},
      create: {
        productId: camisetaProduct.id,
        userId: customer.id,
        authorName: 'Cliente Exemplo',
        rating: 5,
        title: 'Tecido excelente e ótimo caimento',
        comment:
          'Comprei a azul tamanho M e vestiu super bem. Algodão bem macio e não encolheu na lavagem.',
        isVerifiedPurchase: true,
        isApproved: true
      }
    })
  }

  if (moletomProduct) {
    await prisma.productReview.upsert({
      where: {
        productId_userId: { productId: moletomProduct.id, userId: customer.id }
      },
      update: {},
      create: {
        productId: moletomProduct.id,
        userId: customer.id,
        authorName: 'Cliente Exemplo',
        rating: 5,
        title: 'Muito quentinho e bem acabado',
        comment:
          'O capuz é bem estruturado e o tecido interno é super confortável.',
        isVerifiedPurchase: true,
        isApproved: true
      }
    })
  }

  if (garrafaProduct) {
    await prisma.productReview.upsert({
      where: {
        productId_userId: { productId: garrafaProduct.id, userId: customer.id }
      },
      update: {},
      create: {
        productId: garrafaProduct.id,
        userId: customer.id,
        authorName: 'Cliente Exemplo',
        rating: 4,
        title: 'Mantém a água gelada o dia inteiro',
        comment:
          'Acabamento preto fosco muito bonito, só achei a tampa um pouco rígida no início.',
        isVerifiedPurchase: false,
        isApproved: false
      }
    })
  }

  console.log('Seed completo concluído com sucesso.')
}

main()
  .catch(err => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
