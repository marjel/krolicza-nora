import { PrismaClient } from '@prisma/client';

import { navigation, products, shopCategories } from '../src/cms/cms.seed';
import { CategoryNode, NavLink } from '../src/cms/cms.types';

const prisma = new PrismaClient();

const categoryLabelsEn: Record<string, string> = {
  akcesoria: 'Accessories',
  bawelna: 'Cotton bedding',
  celuloza: 'Cellulose bedding',
  domki: 'Houses',
  figurki: 'Figurines',
  galazki: 'Branches',
  granulaty: 'Pellets',
  higiena: 'Hygiene',
  'karma-ratunkowa': 'Recovery food',
  'kawie-domowe': 'Guinea pigs',
  korzenie: 'Roots',
  ksiazka: 'Book',
  kroliki: 'Rabbits',
  'kroliki-galazki': 'Branches',
  'kroliki-siano': 'Hay',
  kuwety: 'Litter boxes',
  kwiaty: 'Flowers',
  lampki: 'Lamps',
  'lozeczka-i-dywaniki': 'Beds and rugs',
  malpy: 'Humans',
  maty: 'Mats',
  miarki: 'Measuring cups',
  miski: 'Bowls',
  mieszanki: 'Mixes',
  naczynia: 'Tableware',
  nasiona: 'Seeds',
  owoce: 'Fruit',
  papugi: 'Parrots',
  parownice: 'Steam cleaners',
  'pasniki-i-kuwetopasniki': 'Hay racks and litter-rack boxes',
  pellet: 'Pellet litter',
  'plyn-na-odklaczanie': 'Hairball support liquid',
  podklady: 'Pads',
  poduszki: 'Pillows',
  probiotyki: 'Probiotics',
  przysmaki: 'Treats',
  siano: 'Hay',
  'srodki-do-czyszczenia': 'Cleaning products',
  'srodki-do-dezynfekcji': 'Disinfectants',
  strzykawki: 'Syringes',
  suplementy: 'Supplements',
  szynszyle: 'Chinchillas',
  tunele: 'Tunnels',
  witaminy: 'Vitamins',
  zabawki: 'Toys',
  ziola: 'Herbs',
  'ziola-jednorodne': 'Single herbs',
};

const pageContent = [
  {
    slug: 'home',
    template: 'home',
    translations: {
      pl: {
        eyebrow: 'Królicza Nora',
        title: 'Strona główna serwisu i wejście do sklepu.',
        body: 'Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy. Sklep W Króliczej Norze będzie najważniejszym miejscem zakupowym, ale cały serwis ma prowadzić do świadomej opieki nad zwierzętami.',
      },
      en: {
        eyebrow: 'Królicza Nora',
        title: 'The main site and gateway to the shop.',
        body: 'This is where we will tell the story of the mission, foster care, adoptions and everyday work. The shop will be the main buying path, while the whole service supports mindful animal care.',
      },
    },
    sections: [
      {
        key: 'mission',
        icon: 'eco',
        pl: {
          title: 'Misja',
          body: 'Nie promujemy klatek ani kojców. Sklep i treści będą wspierały dobrostan, ruch, dietę i mądrą opiekę.',
        },
        en: {
          title: 'Mission',
          body: 'We do not promote cages or pens. The shop and content will support welfare, movement, diet and thoughtful care.',
        },
      },
      {
        key: 'fosters',
        icon: 'pets',
        pl: { title: 'Zwierzaki na tymczasie', body: 'Miejsce na profile zwierząt, opisy potrzeb i aktualny status.' },
        en: { title: 'Foster animals', body: 'Profiles, needs and current status for animals in temporary care.' },
      },
      {
        key: 'social',
        icon: 'share',
        pl: { title: 'Media społecznościowe', body: 'Agregacja aktywności i kanałów, które później podepniemy przez CMS.' },
        en: { title: 'Social media', body: 'A CMS-managed place for channels and social activity.' },
      },
      {
        key: 'video',
        icon: 'smart_display',
        pl: { title: 'Wideo', body: 'Wybrane filmy z YouTube, zarządzane z panelu administratora.' },
        en: { title: 'Video', body: 'Selected YouTube videos managed from the admin panel.' },
      },
    ],
  },
  {
    slug: 'shop',
    template: 'shop',
    translations: {
      pl: {
        eyebrow: 'W Króliczej Norze',
        title: 'Sklep ma być szybki, czytelny i mocno wyeksponowany.',
        body: 'Kategorie są przygotowane jako drzewo CMS. Te same działy, na przykład siano i gałązki, mogą być widoczne w kilku miejscach menu bez duplikowania danych produktowych.',
      },
      en: {
        eyebrow: 'In The Rabbit Burrow',
        title: 'The shop should be fast, clear and strongly exposed.',
        body: 'Categories are prepared as a CMS tree. Shared sections can appear in several menu places without duplicating product data.',
      },
    },
    sections: [
      {
        key: 'callout',
        icon: 'storefront',
        pl: {
          title: 'Kategorie zarządzane z backendu',
          body: 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
        },
        en: {
          title: 'Backend-managed categories',
          body: 'The administrator will change order, names, statuses and visibility without a frontend deployment.',
        },
      },
    ],
  },
];

const checkoutSteps = {
  pl: ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'],
  en: ['Cart', 'Details', 'Delivery', 'Payment', 'Summary'],
};

async function seedCategory(category: CategoryNode, position: number, parentId?: number): Promise<void> {
  const saved = await prisma.productCategory.upsert({
    where: { slug: category.slug },
    update: {
      parentId,
      label: category.label,
      description: category.description,
      status: category.status === 'future' ? 'FUTURE' : 'ACTIVE',
      position,
      isVisible: true,
    },
    create: {
      parentId,
      slug: category.slug,
      label: category.label,
      description: category.description,
      status: category.status === 'future' ? 'FUTURE' : 'ACTIVE',
      position,
      translations: {
        create: [
          { language: 'pl', label: category.label, description: category.description },
          { language: 'en', label: categoryLabelsEn[category.slug] ?? category.label, description: category.description },
        ],
      },
    },
  });

  await prisma.productCategoryTranslation.upsert({
    where: { categoryId_language: { categoryId: saved.id, language: 'pl' } },
    update: { label: category.label, description: category.description },
    create: { categoryId: saved.id, language: 'pl', label: category.label, description: category.description },
  });

  await prisma.productCategoryTranslation.upsert({
    where: { categoryId_language: { categoryId: saved.id, language: 'en' } },
    update: { label: categoryLabelsEn[category.slug] ?? category.label, description: category.description },
    create: {
      categoryId: saved.id,
      language: 'en',
      label: categoryLabelsEn[category.slug] ?? category.label,
      description: category.description,
    },
  });

  for (const [childPosition, child] of (category.children ?? []).entries()) {
    await seedCategory(child, childPosition, saved.id);
  }
}

async function createMenuItem(link: NavLink, area: 'MAIN' | 'UTILITY', position: number, parentId?: number): Promise<void> {
  const saved = await prisma.cmsMenuItem.create({
    data: {
      parentId,
      area,
      label: link.label,
      path: link.path,
      icon: link.icon,
      featured: link.featured ?? false,
      position,
      translations: {
        create: [
          { language: 'pl', label: link.label },
          { language: 'en', label: translateMenuLabel(link.label) },
        ],
      },
    },
  });

  for (const [childPosition, child] of (link.children ?? []).entries()) {
    await createMenuItem(child, area, childPosition, saved.id);
  }
}

function translateMenuLabel(label: string): string {
  const labels: Record<string, string> = {
    Blog: 'Blog',
    Dostępność: 'Accessibility',
    Fundacja: 'Foundation',
    Kontakt: 'Contact',
    Konto: 'Account',
    'Królicza Nora': 'Królicza Nora',
    'Media społecznościowe': 'Social media',
    Misja: 'Mission',
    Statut: 'Statute',
    Wideo: 'Video',
    'W Króliczej Norze': 'In The Rabbit Burrow',
    'Zwierzaki na tymczasie': 'Foster animals',
    'Fundacja Króliczej Nory im. Maczka': 'Maczek Rabbit Burrow Foundation',
    'Króliczki do adopcji': 'Rabbits for adoption',
  };

  return labels[label] ?? label;
}

async function main(): Promise<void> {
  await prisma.productTag.deleteMany();
  await prisma.tagTranslation.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.productMedia.deleteMany();
  await prisma.productTranslation.deleteMany();
  await prisma.cmsMenuItemTranslation.deleteMany();
  await prisma.cmsMenuItem.deleteMany();
  await prisma.cmsSectionTranslation.deleteMany();
  await prisma.cmsSection.deleteMany();
  await prisma.cmsPageTranslation.deleteMany();
  await prisma.cmsPage.deleteMany();

  for (const [position, category] of shopCategories.entries()) {
    await seedCategory(category, position);
  }

  for (const [position, link] of navigation.main.entries()) {
    await createMenuItem(link, 'MAIN', position);
  }

  for (const [position, link] of navigation.utility.entries()) {
    await createMenuItem(link, 'UTILITY', position);
  }

  const tags = await Promise.all(
    [
      { slug: 'testowy', pl: 'Produkt testowy', en: 'Test product' },
      { slug: 'cms', pl: 'Dane z CMS', en: 'CMS-powered data' },
      { slug: 'media', pl: 'Gotowe pod warianty i media', en: 'Ready for variants and media' },
    ].map((tag) =>
      prisma.tag.upsert({
        where: { slug: tag.slug },
        update: { label: tag.pl },
        create: {
          slug: tag.slug,
          label: tag.pl,
          translations: {
            create: [
              { language: 'pl', label: tag.pl },
              { language: 'en', label: tag.en },
            ],
          },
        },
      }),
    ),
  );

  for (const product of products) {
    const category = await prisma.productCategory.findUnique({ where: { slug: product.categorySlug } });
    const savedProduct = await prisma.product.upsert({
      where: { sku: product.id },
      update: {
        slug: product.id,
        name: product.name,
        description: product.description,
        priceCents: product.priceCents,
        categoryId: category?.id,
        stock: 25,
        isActive: true,
      },
      create: {
        sku: product.id,
        slug: product.id,
        name: product.name,
        description: product.description,
        priceCents: product.priceCents,
        categoryId: category?.id,
        stock: 25,
        isActive: true,
      },
    });

    await prisma.productTranslation.upsert({
      where: { productId_language: { productId: savedProduct.id, language: 'pl' } },
      update: {
        name: product.name,
        description: product.description,
        longDescription: 'Szczegółowy opis produktu będzie zarządzany w CMS. Ten widok rezerwuje miejsce na galerię, parametry, warianty, zalecenia i informacje prawne.',
        properties: ['Produkt testowy', 'Dane z CMS', 'Gotowe pod warianty i media'],
      },
      create: {
        productId: savedProduct.id,
        language: 'pl',
        name: product.name,
        description: product.description,
        longDescription: 'Szczegółowy opis produktu będzie zarządzany w CMS. Ten widok rezerwuje miejsce na galerię, parametry, warianty, zalecenia i informacje prawne.',
        properties: ['Produkt testowy', 'Dane z CMS', 'Gotowe pod warianty i media'],
      },
    });

    await prisma.productTranslation.upsert({
      where: { productId_language: { productId: savedProduct.id, language: 'en' } },
      update: {
        name: product.name,
        description: product.description,
        longDescription: 'Detailed product content will be managed in the CMS. This view reserves space for gallery, parameters, variants, recommendations and legal information.',
        properties: ['Test product', 'CMS-powered data', 'Ready for variants and media'],
      },
      create: {
        productId: savedProduct.id,
        language: 'en',
        name: product.name,
        description: product.description,
        longDescription: 'Detailed product content will be managed in the CMS. This view reserves space for gallery, parameters, variants, recommendations and legal information.',
        properties: ['Test product', 'CMS-powered data', 'Ready for variants and media'],
      },
    });

    await prisma.productMedia.deleteMany({ where: { productId: savedProduct.id } });
    await prisma.productMedia.createMany({
      data: product.gallery.map((image, position) => ({
        productId: savedProduct.id,
        src: image.src,
        alt: image.alt,
        position,
      })),
    });

    for (const tag of tags) {
      await prisma.productTag.upsert({
        where: { productId_tagId: { productId: savedProduct.id, tagId: tag.id } },
        update: {},
        create: { productId: savedProduct.id, tagId: tag.id },
      });
    }
  }

  for (const page of pageContent) {
    const savedPage = await prisma.cmsPage.upsert({
      where: { slug: page.slug },
      update: { template: page.template, isPublished: true },
      create: { slug: page.slug, template: page.template },
    });

    for (const language of ['pl', 'en'] as const) {
      const translation = page.translations[language];
      await prisma.cmsPageTranslation.upsert({
        where: { pageId_language: { pageId: savedPage.id, language } },
        update: translation,
        create: { pageId: savedPage.id, language, ...translation },
      });
    }

    for (const [position, section] of page.sections.entries()) {
      const savedSection = await prisma.cmsSection.upsert({
        where: { pageId_sectionKey: { pageId: savedPage.id, sectionKey: section.key } },
        update: { icon: section.icon, position },
        create: { pageId: savedPage.id, sectionKey: section.key, icon: section.icon, position },
      });

      for (const language of ['pl', 'en'] as const) {
        await prisma.cmsSectionTranslation.upsert({
          where: { sectionId_language: { sectionId: savedSection.id, language } },
          update: section[language],
          create: { sectionId: savedSection.id, language, ...section[language] },
        });
      }
    }
  }

  const checkoutPage = await prisma.cmsPage.upsert({
    where: { slug: 'checkout' },
    update: { template: 'checkout' },
    create: { slug: 'checkout', template: 'checkout' },
  });

  for (const language of ['pl', 'en'] as const) {
    await prisma.cmsSection.upsert({
      where: { pageId_sectionKey: { pageId: checkoutPage.id, sectionKey: `steps-${language}` } },
      update: { position: 0 },
      create: { pageId: checkoutPage.id, sectionKey: `steps-${language}`, position: 0 },
    });
  }

  console.log(`Seeded CMS data: ${shopCategories.length} root categories, ${products.length} products, ${pageContent.length + 1} pages.`);
  console.log(`Checkout steps: ${checkoutSteps.pl.join(' > ')} / ${checkoutSteps.en.join(' > ')}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
