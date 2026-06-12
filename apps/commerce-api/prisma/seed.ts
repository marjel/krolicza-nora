import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient({ datasourceUrl: process.env.COMMERCE_DATABASE_URL });

const categories = [
  { slug: 'kroliki', label: 'Króliki', description: 'Pełny katalog produktów dla królików.' },
  { slug: 'kroliki-siano', label: 'Siano', parent: 'kroliki' },
  { slug: 'kroliki-galazki', label: 'Gałązki', parent: 'kroliki' },
  { slug: 'ziola', label: 'Zioła', parent: 'kroliki' },
  { slug: 'mieszanki', label: 'Mieszanki', parent: 'ziola' },
  { slug: 'ziola-jednorodne', label: 'Zioła jednorodne', parent: 'ziola' },
  { slug: 'kwiaty', label: 'Kwiaty', parent: 'ziola' },
  { slug: 'granulaty', label: 'Granulaty', parent: 'kroliki' },
  { slug: 'suplementy', label: 'Suplementy', parent: 'kroliki' },
  { slug: 'probiotyki', label: 'Probiotyki', parent: 'suplementy' },
  { slug: 'witaminy', label: 'Witaminy', parent: 'suplementy' },
  { slug: 'karma-ratunkowa', label: 'Karma ratunkowa', parent: 'suplementy' },
  { slug: 'plyn-na-odklaczanie', label: 'Płyn na odkłaczanie', parent: 'suplementy' },
  { slug: 'przysmaki', label: 'Przysmaki', parent: 'kroliki' },
  { slug: 'korzenie', label: 'Korzenie', parent: 'przysmaki' },
  { slug: 'owoce', label: 'Owoce', parent: 'przysmaki' },
  { slug: 'nasiona', label: 'Nasiona', parent: 'przysmaki' },
  { slug: 'higiena', label: 'Higiena', parent: 'kroliki' },
  { slug: 'pellet', label: 'Pellet', parent: 'higiena' },
  { slug: 'celuloza', label: 'Celuloza', parent: 'higiena' },
  { slug: 'bawelna', label: 'Bawełna', parent: 'higiena' },
  { slug: 'podklady', label: 'Podkłady', parent: 'higiena' },
  { slug: 'maty', label: 'Maty', parent: 'higiena' },
  { slug: 'srodki-do-czyszczenia', label: 'Środki do czyszczenia', parent: 'higiena' },
  { slug: 'srodki-do-dezynfekcji', label: 'Środki do dezynfekcji', parent: 'higiena' },
  { slug: 'parownice', label: 'Parownice', parent: 'higiena' },
  { slug: 'pasniki-i-kuwetopasniki', label: 'Paśniki i kuwetopaśniki', parent: 'kroliki' },
  { slug: 'akcesoria', label: 'Akcesoria', parent: 'kroliki' },
  { slug: 'kuwety', label: 'Kuwety', parent: 'akcesoria' },
  { slug: 'miski', label: 'Miski', parent: 'akcesoria' },
  { slug: 'zabawki', label: 'Zabawki', parent: 'akcesoria' },
  { slug: 'strzykawki', label: 'Strzykawki', parent: 'akcesoria' },
  { slug: 'miarki', label: 'Miarki', parent: 'akcesoria' },
  { slug: 'domki', label: 'Domki', parent: 'kroliki' },
  { slug: 'tunele', label: 'Tunele', parent: 'kroliki' },
  { slug: 'lozeczka-i-dywaniki', label: 'Łóżeczka i dywaniki', parent: 'kroliki' },
  { slug: 'szynszyle', label: 'Szynszyle', status: 'FUTURE' as const },
  { slug: 'kawie-domowe', label: 'Kawie domowe' },
  { slug: 'kawie-siano', label: 'Siano', parent: 'kawie-domowe' },
  { slug: 'kawie-ziola', label: 'Zioła', parent: 'kawie-domowe' },
  { slug: 'kawie-galazki', label: 'Gałązki', parent: 'kawie-domowe' },
  { slug: 'kawie-granulat', label: 'Granulat', parent: 'kawie-domowe' },
  { slug: 'kawie-akcesoria', label: 'Akcesoria', parent: 'kawie-domowe' },
  { slug: 'kawie-domki', label: 'Domki', parent: 'kawie-domowe' },
  { slug: 'kawie-tunele', label: 'Tunele', parent: 'kawie-domowe' },
  { slug: 'papugi', label: 'Papugi' },
  { slug: 'papugi-klatki', label: 'Klatki', parent: 'papugi' },
  { slug: 'papugi-pokarm', label: 'Pokarm', parent: 'papugi' },
  { slug: 'papugi-zabawki', label: 'Zabawki', parent: 'papugi' },
  { slug: 'malpy', label: 'Małpy' },
  { slug: 'lampki', label: 'Lampki', parent: 'malpy' },
  { slug: 'naczynia', label: 'Naczynia', parent: 'malpy' },
  { slug: 'poduszki', label: 'Poduszki', parent: 'malpy' },
  { slug: 'figurki', label: 'Figurki', parent: 'malpy' },
  { slug: 'ksiazka', label: 'Książka', parent: 'malpy' },
];

const products = [
  {
    sku: 'hay-1',
    slug: 'siano-lakowe',
    category: 'kroliki-siano',
    name: 'Siano łąkowe',
    description: 'Aromatyczne siano łąkowe jako baza codziennej diety królików.',
    priceCents: 2499,
    image: 'assets/products/realistic/meadow-hay.png',
  },
  {
    sku: 'branches-1',
    slug: 'galazki-jabloni',
    category: 'kroliki-galazki',
    name: 'Gałązki jabłoni',
    description: 'Naturalne gałązki jabłoni do ścierania zębów.',
    priceCents: 1850,
    image: 'assets/products/realistic/apple-branches.png',
  },
  {
    sku: 'herbs-1',
    slug: 'mieszanka-ziol',
    category: 'ziola',
    name: 'Mieszanka ziół',
    description: 'Suszone liście i kwiaty jako urozmaicenie diety.',
    priceCents: 3100,
    image: 'assets/products/realistic/rabbit-herbs.png',
  },
  {
    sku: 'pellets-1',
    slug: 'granulat-wysokowloknisty',
    category: 'granulaty',
    name: 'Granulat wysokowłóknisty',
    description: 'Uzupełniający granulat z wysoką zawartością włókna.',
    priceCents: 3990,
    image: 'assets/products/realistic/rabbit-pellets.png',
  },
  {
    sku: 'probiotic-1',
    slug: 'probiotyk-dla-krolikow',
    category: 'probiotyki',
    name: 'Probiotyk dla królików',
    description: 'Wsparcie układu pokarmowego królików.',
    priceCents: 4590,
    image: 'assets/products/realistic/rabbit-probiotic.png',
  },
];

async function main() {
  const ids = new Map<string, number>();

  for (const [position, category] of categories.entries()) {
    const parentId = category.parent ? ids.get(category.parent) : undefined;
    const saved = await prisma.productCategory.upsert({
      where: { slug: category.slug },
      update: {
        parentId,
        label: category.label,
        description: category.description,
        status: category.status ?? 'ACTIVE',
        position,
      },
      create: {
        parentId,
        slug: category.slug,
        label: category.label,
        description: category.description,
        status: category.status ?? 'ACTIVE',
        position,
        translations: { create: { language: 'pl', label: category.label, description: category.description } },
      },
    });
    ids.set(category.slug, saved.id);
  }

  for (const product of products) {
    const categoryId = ids.get(product.category);
    const saved = await prisma.product.upsert({
      where: { sku: product.sku },
      update: { categoryId, name: product.name, description: product.description, priceCents: product.priceCents, stock: 25 },
      create: {
        sku: product.sku,
        slug: product.slug,
        categoryId,
        name: product.name,
        description: product.description,
        priceCents: product.priceCents,
        stock: 25,
      },
    });
    await prisma.productTranslation.upsert({
      where: { productId_language: { productId: saved.id, language: 'pl' } },
      update: { name: product.name, description: product.description },
      create: { productId: saved.id, language: 'pl', name: product.name, description: product.description },
    });
    await prisma.productMedia.deleteMany({ where: { productId: saved.id } });
    await prisma.productMedia.create({
      data: { productId: saved.id, src: product.image, alt: product.name, usage: 'BOTH' },
    });
  }

  await prisma.productCategory.deleteMany({
    where: { slug: { in: ['siano', 'galazki'] } },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
