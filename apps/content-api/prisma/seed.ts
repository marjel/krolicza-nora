import { PrismaClient } from '../src/generated/prisma';

import { navigation, products, shopCategories } from '../src/cms/cms.seed';
import { CategoryNode, NavLink } from '../src/cms/cms.types';
import { ORGANIZATION_IMPORT } from '../src/cms/organization-import.data';

const prisma = new PrismaClient();

const cmsTagSeed = [
  { slug: 'kroliki', label: 'kr\u00f3liki', group: 'blog' },
  { slug: 'zwierzeta', label: 'zwierz\u0119ta', group: 'blog' },
  { slug: 'ludzie', label: 'ludzie', group: 'blog' },
  { slug: 'zdrowie', label: 'zdrowie', group: 'blog' },
  { slug: 'filozofia', label: 'filozofia', group: 'blog' },
  { slug: 'prawo', label: 'prawo', group: 'blog' },
  { slug: 'adopcje', label: 'adopcje', group: 'blog' },
  { slug: 'dieta', label: 'dieta', group: 'blog' },
  { slug: 'laczenie', label: '\u0142\u0105czenie', group: 'blog' },
  { slug: 'kastracja', label: 'kastracja', group: 'blog' },
  { slug: 'hodowle', label: 'hodowle', group: 'blog' },
  { slug: 'prawa-zwierzat', label: 'prawa zwierz\u0105t', group: 'blog' },
  { slug: 'ptaki', label: 'ptaki', group: 'blog' },
  { slug: 'papugi', label: 'papugi', group: 'blog' },
  { slug: 'kawie-domowe', label: 'kawie domowe', group: 'blog' },
  { slug: 'szynszyle', label: 'szynszyle', group: 'blog' },
  { slug: 'krolik', label: 'kr\u00f3lik', group: 'blog' },
  { slug: 'fundacja', label: 'fundacja', group: 'blog' },
  { slug: 'maczus', label: 'maczu\u015b', group: 'blog' },
  { slug: 'siano', label: 'siano', group: 'blog' },
  { slug: 'filmy', label: 'filmy', group: 'blog' },
  { slug: 'facebook', label: 'facebook', group: 'blog' },
  { slug: 'polska', label: 'Polska', group: 'region' },
  { slug: 'europa', label: 'Europa', group: 'region' },
];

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
        body: 'Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy. Sklep w Króliczej Norze będzie najważniejszym miejscem zakupowym, ale cały serwis ma prowadzić do świadomej opieki nad zwierzętami.',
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
        eyebrow: 'Sklep w Króliczej Norze',
        title: 'Sklep ma być szybki, czytelny i mocno wyeksponowany.',
        body: 'Kategorie są przygotowane jako drzewo CMS. Te same działy, na przykład siano i gałązki, mogą być widoczne w kilku miejscach menu bez duplikowania danych produktowych.',
      },
      en: {
        eyebrow: 'The Rabbit Burrow Shop',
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
  {
    slug: 'blog',
    template: 'blog',
    translations: {
      pl: {
        eyebrow: 'Blog',
        title: 'Artykuły o dobrostanie, diecie i świadomej opiece.',
        body: 'Lista artykułów będzie zarządzana z CMS. Administrator będzie mógł dodawać tagi, oceny i komentarze w kolejnych etapach.',
      },
      en: {
        eyebrow: 'Blog',
        title: 'Articles about welfare, diet and thoughtful care.',
        body: 'The article list will be managed from the CMS. Tags, ratings and comments will be added in later stages.',
      },
    },
    tagSlugs: ['kroliki', 'zwierzeta', 'zdrowie', 'adopcje', 'fundacja'],
    sections: [],
  },
  {
    slug: 'fundacja',
    template: 'foundation',
    translations: {
      pl: {
        eyebrow: 'Fundacja',
        title: 'Fundacja Króliczej Nory im. Maczka.',
        body: 'Miejsce na podstawowe informacje, statut oraz króliki do adopcji. Osobna strona fundacji będzie rozwijana równolegle.',
      },
      en: {
        eyebrow: 'Foundation',
        title: 'Maczek Rabbit Burrow Foundation.',
        body: 'A place for basic information, statute and rabbits available for adoption. A separate foundation website will be developed in parallel.',
      },
    },
    sections: [
      {
        key: 'statute',
        icon: 'description',
        pl: { title: 'Statut', body: 'Dokumenty i podstawy działania fundacji.' },
        en: { title: 'Statute', body: 'Documents and operating principles of the foundation.' },
      },
      {
        key: 'adoptions',
        icon: 'favorite',
        pl: { title: 'Króliczki do adopcji', body: 'Profile królików do adopcji będą zarządzane z CMS.' },
        en: { title: 'Rabbits for adoption', body: 'Adoption profiles will be managed from the CMS.' },
      },
    ],
  },
  {
    slug: 'kontakt',
    template: 'contact',
    translations: {
      pl: {
        eyebrow: 'Kontakt',
        title: 'Dane sklepu, dane fundacji, formularz i czat AI.',
        body: 'Tu trafią dane kontaktowe, formularze oraz przyszła obsługa rozmów z użytkownikiem.',
      },
      en: {
        eyebrow: 'Contact',
        title: 'Shop details, foundation details, form and AI chat.',
        body: 'Contact details, forms and future user conversation support will live here.',
      },
    },
    sections: [],
  },
  {
    slug: 'konto',
    template: 'account',
    translations: {
      pl: {
        eyebrow: 'Konto',
        title: 'Logowanie, dane konta i historia zamówień.',
        body: 'Panel konta będzie połączony z użytkownikami, zamówieniami i zgodami.',
      },
      en: {
        eyebrow: 'Account',
        title: 'Login, account details and order history.',
        body: 'The account panel will connect users, orders and consents.',
      },
    },
    sections: [],
  },
  {
    slug: 'dostepnosc',
    template: 'accessibility',
    translations: {
      pl: {
        eyebrow: 'Dostępność',
        title: 'Ustawienia dostępności serwisu.',
        body: 'Miejsce na ustawienia większego tekstu, ograniczenia animacji, kontrastu i deklarację dostępności.',
      },
      en: {
        eyebrow: 'Accessibility',
        title: 'Service accessibility settings.',
        body: 'A place for larger text, reduced motion, contrast settings and the accessibility statement.',
      },
    },
    sections: [],
  },
  {
    slug: 'koszyk',
    template: 'cart',
    translations: {
      pl: {
        eyebrow: 'Koszyk',
        title: 'Koszyk i początek kreatora zamówienia.',
        body: 'Koszyk będzie połączony z najmocniejszym elementem sklepu: wygodnym kreatorem zamówienia.',
      },
      en: {
        eyebrow: 'Cart',
        title: 'Cart and order creator start.',
        body: 'The cart will connect to the strongest part of the shop: an ergonomic order creator.',
      },
    },
    sections: [],
  },
  {
    slug: 'dobrostan-krolika-bez-klatki',
    template: 'article',
    translations: {
      pl: {
        eyebrow: 'Dobrostan',
        title: 'Królik bez klatki: podstawy bezpiecznej przestrzeni.',
        body: 'Roboczy artykuł startowy. Docelowo artykuły będą miały tagi, komentarze, oceny i pełne zarządzanie publikacją.',
        shortBody: 'Jak przygotować królikowi bezpieczną przestrzeń bez klatki i wspierać jego naturalne zachowania.',
        longBody: '<p>Królik nie potrzebuje klatki jako domu. Potrzebuje bezpiecznej, dobrze przygotowanej przestrzeni, w której może swobodnie się poruszać, odpoczywać i realizować naturalne zachowania.</p><h2>Bezpieczna przestrzeń</h2><p>Zabezpiecz przewody, usuń trujące rośliny i zapewnij królikowi kryjówki, tunele oraz stabilną kuwetę.</p>',
      },
      en: {
        eyebrow: 'Welfare',
        title: 'A rabbit without a cage: basics of a safe space.',
        body: 'A starter article draft. Articles will later support tags, comments, ratings and full publishing workflow.',
        shortBody: 'How to prepare a safe cage-free space that supports a rabbit’s natural behaviours.',
        longBody: '<p>A rabbit does not need a cage as a home. It needs a safe, well-prepared space where it can move freely, rest and express natural behaviours.</p>',
      },
    },
    tagSlugs: ['kroliki', 'zwierzeta', 'zdrowie', 'dieta'],
    sections: [],
  },
];

pageContent.push(
  {
    slug: 'misja',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Królicza Nora', title: 'Misja', body: 'Nie sprzedajemy klatek ani kojców. Promujemy świadomą opiekę, dobrostan i bezpieczną przestrzeń dla zwierząt.' },
      en: { eyebrow: 'Rabbit Burrow', title: 'Mission', body: 'We do not sell cages or pens. We promote thoughtful care, welfare and safe spaces for animals.' },
    },
    sections: [],
  },
  {
    slug: 'zwierzaki-na-tymczasie',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Królicza Nora', title: 'Zwierzaki na tymczasie', body: 'Profile zwierząt przebywających pod tymczasową opieką oraz informacje o ich aktualnych potrzebach.' },
      en: { eyebrow: 'Rabbit Burrow', title: 'Foster animals', body: 'Profiles of animals in temporary care and information about their current needs.' },
    },
    sections: [],
  },
  {
    slug: 'media-spolecznosciowe',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Królicza Nora', title: 'Media społecznościowe', body: 'Aktualności oraz odnośniki do kanałów społecznościowych Króliczej Nory.' },
      en: { eyebrow: 'Rabbit Burrow', title: 'Social media', body: 'Updates and links to Rabbit Burrow social media channels.' },
    },
    sections: [],
  },
  {
    slug: 'wideo',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Królicza Nora', title: 'Wideo', body: 'Wybrane materiały wideo z naszego kanału YouTube.' },
      en: { eyebrow: 'Rabbit Burrow', title: 'Video', body: 'Selected videos from our YouTube channel.' },
    },
    sections: [],
  },
  {
    slug: 'o-fundacji',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Fundacja', title: 'Fundacja Króliczej Nory im. Maczka', body: 'Podstawowe informacje o fundacji, jej misji i prowadzonych działaniach.' },
      en: { eyebrow: 'Foundation', title: 'Maczek Rabbit Burrow Foundation', body: 'Basic information about the foundation, its mission and activities.' },
    },
    sections: [],
  },
  {
    slug: 'cel',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Fundacja', title: 'Cel fundacji', body: 'Cele Fundacji Króliczej Nory i kierunki jej działań.' },
      en: { eyebrow: 'Foundation', title: 'Foundation purpose', body: 'The goals of the Rabbit Burrow Foundation and the direction of its work.' },
    },
    sections: [],
  },
  {
    slug: 'statut',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Fundacja', title: 'Statut', body: 'Statut oraz dokumenty określające zasady działania fundacji.' },
      en: { eyebrow: 'Foundation', title: 'Statute', body: 'The statute and documents defining how the foundation operates.' },
    },
    sections: [],
  },
  {
    slug: 'dane',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Fundacja', title: 'Dane fundacji', body: 'Dane rejestrowe i kontaktowe Fundacji Króliczej Nory.' },
      en: { eyebrow: 'Foundation', title: 'Foundation details', body: 'Registration and contact details of the Rabbit Burrow Foundation.' },
    },
    sections: [],
  },
  {
    slug: 'adopcje',
    template: 'page',
    translations: {
      pl: { eyebrow: 'Fundacja', title: 'Króliczki do adopcji', body: 'Profile królików poszukujących odpowiedzialnych domów.' },
      en: { eyebrow: 'Foundation', title: 'Rabbits for adoption', body: 'Profiles of rabbits looking for responsible homes.' },
    },
    sections: [],
  },
);

const checkoutSteps = {
  pl: ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'],
  en: ['Cart', 'Details', 'Delivery', 'Payment', 'Summary'],
};

const assetFolders = [
  { slug: 'produkty', name: 'Produkty', position: 0 },
  { slug: 'content', name: 'Content', position: 1 },
  { slug: 'blog', name: 'Blog', position: 2 },
];

function assetFolderSlugFor(src: string): string {
  return src.includes('/products/') ? 'produkty' : 'content';
}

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
    Adopcje: 'Adoptions',
    Dostępność: 'Accessibility',
    Fundacja: 'Foundation',
    Kontakt: 'Contact',
    Konto: 'Account',
    'Królicza Nora': 'Królicza Nora',
    'Media społecznościowe': 'Social media',
    Misja: 'Mission',
    Statut: 'Statute',
    Wideo: 'Video',
    'Sklep w Króliczej Norze': 'The Rabbit Burrow Shop',
    'Zwierzaki na tymczasie': 'Foster animals',
    'Fundacja Króliczej Nory im. Maczka': 'Maczek Rabbit Burrow Foundation',
    'Króliczki do adopcji': 'Rabbits for adoption',
    'Wyszukiwarka na mapie': 'Map search',
    'Kreator opiekuna': 'Guardian creator',
  };

  return labels[label] ?? label;
}

async function main(): Promise<void> {
  await prisma.user.upsert({
    where: { email: 'user' },
    update: { password: 'user', role: 'CUSTOMER' },
    create: { email: 'user', password: 'user', role: 'CUSTOMER' },
  });
  await prisma.user.upsert({
    where: { email: 'admin' },
    update: { password: 'admin', role: 'ADMIN' },
    create: { email: 'admin', password: 'admin', role: 'ADMIN' },
  });

  await prisma.productTag.deleteMany();
  await (prisma as any).adoptionRabbitMedia?.deleteMany?.();
  await (prisma as any).adoptionRabbitDisease?.deleteMany?.();
  await (prisma as any).adoptionRabbit?.deleteMany?.();
  await (prisma as any).adoptionListing?.deleteMany?.();
  await (prisma as any).rabbitDisease?.deleteMany?.();
  await prisma.cmsSectionMedia.deleteMany();
  await prisma.cmsAsset.deleteMany();
  await prisma.cmsAssetFolder.deleteMany();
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

  const savedAssetFolders = new Map<string, number>();

  for (const folder of assetFolders) {
    const savedFolder = await prisma.cmsAssetFolder.create({ data: folder });
    savedAssetFolders.set(folder.slug, savedFolder.id);
  }

  const tags = await Promise.all(
    [
      { slug: 'testowy', pl: 'Produkt testowy', en: 'Test product' },
      { slug: 'cms', pl: 'Dane z CMS', en: 'CMS-powered data' },
      { slug: 'media', pl: 'Gotowe pod warianty i media', en: 'Ready for variants and media' },
      { slug: 'polecane-dla-krolikow', pl: 'Polecane dla królików', en: 'Recommended for rabbits' },
      { slug: 'wspiera-fundacje', pl: 'Wspiera fundację', en: 'Supports the foundation' },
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
        usage: position === 0 ? 'BOTH' : 'LONG',
        position,
      })),
    });

    for (const image of product.gallery) {
      const folderId = savedAssetFolders.get(assetFolderSlugFor(image.src));

      await prisma.cmsAsset.upsert({
        where: { src: image.src },
        update: { folderId, name: image.alt, alt: image.alt, kind: 'IMAGE' },
        create: { folderId, name: image.alt, src: image.src, alt: image.alt, kind: 'IMAGE' },
      });
    }

    const productTags = tags.filter((tag) =>
      tag.slug !== 'wspiera-fundacje' || ['hay-1', 'herbs-1', 'probiotic-1'].includes(product.id),
    );

    for (const tag of productTags) {
      await prisma.productTag.upsert({
        where: { productId_tagId: { productId: savedProduct.id, tagId: tag.id } },
        update: {},
        create: { productId: savedProduct.id, tagId: tag.id },
      });
    }
  }

  const diseaseInputs = [
    ['pasteurelloza', 'Pasteurelloza'],
    ['ec', 'E. cuniculi'],
    ['problemy-stomatologiczne', 'Problemy stomatologiczne'],
    ['choroby-ukladu-moczowego', 'Choroby układu moczowego'],
    ['pododermatitis', 'Pododermatitis'],
    ['problemy-zatokowe', 'Problemy zatokowe'],
    ['megacolon', 'Megacolon'],
    ['niepelnosprawnosc-ruchowa', 'Niepełnosprawność ruchowa'],
  ];
  const diseaseMap = new Map<string, any>();
  for (const [position, [slug, label]] of diseaseInputs.entries()) {
    const disease = await (prisma as any).rabbitDisease.upsert({
      where: { slug },
      update: { label, position },
      create: { slug, label, position },
    });
    diseaseMap.set(slug, disease);
  }
  const regionInputs = [
    ['dolnoslaskie', 'Dolnośląskie'],
    ['kujawsko-pomorskie', 'Kujawsko-pomorskie'],
    ['lubelskie', 'Lubelskie'],
    ['lubuskie', 'Lubuskie'],
    ['lodzkie', 'Łódzkie'],
    ['malopolskie', 'Małopolskie'],
    ['mazowieckie', 'Mazowieckie'],
    ['opolskie', 'Opolskie'],
    ['podkarpackie', 'Podkarpackie'],
    ['podlaskie', 'Podlaskie'],
    ['pomorskie', 'Pomorskie'],
    ['slaskie', 'Śląskie'],
    ['swietokrzyskie', 'Świętokrzyskie'],
    ['warminsko-mazurskie', 'Warmińsko-mazurskie'],
    ['wielkopolskie', 'Wielkopolskie'],
    ['zachodniopomorskie', 'Zachodniopomorskie'],
  ];
  for (const [position, [slug, label]] of regionInputs.entries()) {
    await prisma.region.upsert({
      where: { slug },
      update: { label, position: (position + 1) * 10 },
      create: { slug, label, position: (position + 1) * 10 },
    });
  }

  const adoptionAssets = await Promise.all([
    ['rabbit-adoption-1', 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=1200&q=80'],
    ['rabbit-adoption-2', 'https://images.unsplash.com/photo-1591382386627-349b692688ff?auto=format&fit=crop&w=1200&q=80'],
    ['rabbit-adoption-3', 'https://images.unsplash.com/photo-1583301286816-f4f05e1e8b25?auto=format&fit=crop&w=1200&q=80'],
    ['rabbit-adoption-4', 'https://images.unsplash.com/photo-1619443090610-604636a16182?auto=format&fit=crop&w=1200&q=80'],
  ].map(([name, src]) => prisma.cmsAsset.upsert({
    where: { src },
    update: { name, alt: 'Królik do adopcji', kind: 'IMAGE' },
    create: { name, src, alt: 'Królik do adopcji', kind: 'IMAGE' },
  })));

  const adoptionNames = [
    ['Pola', 'Tola'], ['Maczek'], ['Luna'], ['Figa', 'Mika'], ['Bruno'],
    ['Klara'], ['Tofik'], ['Nela', 'Nuta'], ['Bazyli'], ['Szelka'],
    ['Hugo'], ['Malina'], ['Róża', 'Ruta'], ['Pixel'], ['Mela'],
    ['Fenek'], ['Karmel'], ['Łatka'], ['Nori', 'Nana'], ['Gucio'],
  ];

  for (const [index, rabbitNames] of adoptionNames.entries()) {
    const title = `${rabbitNames.join(' i ')} szuka${rabbitNames.length > 1 ? 'ją' : ''} domu`;
    const slug = `adopcja-${index + 1}-${rabbitNames.join('-').toLowerCase()}`;
    const listing = await (prisma as any).adoptionListing.upsert({
      where: { slug },
      update: {
        title,
        organization: index % 3 === 0 ? 'Fundacja Króliczej Nory im. Maczka' : 'Dom tymczasowy Króliczej Nory',
        location: ['Poznań', 'Warszawa', 'Kraków', 'Wrocław', 'Gdańsk'][index % 5],
        regionSlug: 'wielkopolskie',
        contactEmail: 'kroliczanora.poznan@gmail.com',
        isPublished: true,
        position: index,
      },
      create: {
        slug,
        title,
        organization: index % 3 === 0 ? 'Fundacja Króliczej Nory im. Maczka' : 'Dom tymczasowy Króliczej Nory',
        location: ['Poznań', 'Warszawa', 'Kraków', 'Wrocław', 'Gdańsk'][index % 5],
        regionSlug: 'wielkopolskie',
        contactEmail: 'kroliczanora.poznan@gmail.com',
        isPublished: true,
        position: index,
      },
    });

    for (const [position, name] of rabbitNames.entries()) {
      const savedRabbit = await (prisma as any).adoptionRabbit.create({
        data: {
          listingId: listing.id,
          name,
          sex: position % 2 === 0 ? 'FEMALE' : 'MALE',
          isVaccinated: index % 2 === 0,
          isCastrated: index % 3 !== 0,
          description: `<p>${name} czeka na spokojny, świadomy dom bez klatki i z dobrą opieką weterynaryjną.</p>`,
          position,
        },
      });
      await (prisma as any).adoptionRabbitMedia.create({
        data: { rabbitId: savedRabbit.id, assetId: adoptionAssets[(index + position) % adoptionAssets.length].id, alt: name, position: 0 },
      });
      await (prisma as any).adoptionRabbitMedia.create({
        data: { rabbitId: savedRabbit.id, assetId: adoptionAssets[(index + position + 1) % adoptionAssets.length].id, alt: `${name} - drugie zdjęcie`, position: 1 },
      });
      if (index % 5 === 0) {
        const disease = diseaseMap.get('problemy-stomatologiczne');
        if (disease) {
          await (prisma as any).adoptionRabbitDisease.create({ data: { rabbitId: savedRabbit.id, diseaseId: disease.id } });
        }
      }
    }
  }
  const savedCmsTags = new Map<string, number>();
  for (const [position, tag] of cmsTagSeed.entries()) {
    const savedTag = await prisma.cmsTag.upsert({
      where: { slug: tag.slug },
      update: { label: tag.label, group: tag.group, position },
      create: { slug: tag.slug, label: tag.label, group: tag.group, position },
    });
    savedCmsTags.set(savedTag.slug, savedTag.id);
  }
  for (const page of pageContent) {
    const savedPage = await prisma.cmsPage.upsert({
      where: { slug: page.slug },
      update: {
        template: page.template,
        isPublished: true,
        ...(page.template === 'article' ? {
          shortImageSrc: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=1200&q=80',
          shortImageAlt: 'Królik odpoczywający w bezpiecznej przestrzeni',
          shortImagePosition: 'TOP' as const,
        } : {}),
      },
      create: {
        slug: page.slug,
        template: page.template,
        ...(page.template === 'article' ? {
          shortImageSrc: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=1200&q=80',
          shortImageAlt: 'Królik odpoczywający w bezpiecznej przestrzeni',
          shortImagePosition: 'TOP' as const,
        } : {}),
      },
    });

    for (const language of ['pl', 'en'] as const) {
      const translation = page.translations[language];
      await prisma.cmsPageTranslation.upsert({
        where: { pageId_language: { pageId: savedPage.id, language } },
        update: translation,
        create: { pageId: savedPage.id, language, ...translation },
      });
    }

    const pageTagSlugs = 'tagSlugs' in page ? page.tagSlugs : [];
    await prisma.cmsPageTag.deleteMany({ where: { pageId: savedPage.id } });
    if (pageTagSlugs?.length) {
      await prisma.cmsPageTag.createMany({
        data: pageTagSlugs
          .map((slug) => savedCmsTags.get(slug))
          .filter((tagId): tagId is number => Boolean(tagId))
          .map((tagId) => ({ pageId: savedPage.id, tagId })),
        skipDuplicates: true,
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

  await prisma.cmsPageTranslation.upsert({
    where: { pageId_language: { pageId: checkoutPage.id, language: 'pl' } },
    update: {
      eyebrow: 'Zamówienie',
      title: 'Kreator zamówienia',
      body: 'Kolejne kroki koszyka, danych, dostawy, płatności i podsumowania będą zarządzane przez backend.',
    },
    create: {
      pageId: checkoutPage.id,
      language: 'pl',
      eyebrow: 'Zamówienie',
      title: 'Kreator zamówienia',
      body: 'Kolejne kroki koszyka, danych, dostawy, płatności i podsumowania będą zarządzane przez backend.',
    },
  });

  await prisma.cmsPageTranslation.upsert({
    where: { pageId_language: { pageId: checkoutPage.id, language: 'en' } },
    update: {
      eyebrow: 'Order',
      title: 'Order creator',
      body: 'Cart, details, delivery, payment and summary steps will be managed by the backend.',
    },
    create: {
      pageId: checkoutPage.id,
      language: 'en',
      eyebrow: 'Order',
      title: 'Order creator',
      body: 'Cart, details, delivery, payment and summary steps will be managed by the backend.',
    },
  });

  for (const language of ['pl', 'en'] as const) {
    await prisma.cmsSection.upsert({
      where: { pageId_sectionKey: { pageId: checkoutPage.id, sectionKey: `steps-${language}` } },
      update: { position: 0 },
      create: { pageId: checkoutPage.id, sectionKey: `steps-${language}`, position: 0 },
    });
  }

  for (const organization of ORGANIZATION_IMPORT) {
    await (prisma as any).animalOrganization.upsert({
      where: { slug: organization.slug },
      update: organization,
      create: organization,
    });
  }

  console.log(`Seeded CMS data: ${shopCategories.length} root categories, ${products.length} products, ${pageContent.length + 1} pages, ${ORGANIZATION_IMPORT.length} organizations.`);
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

