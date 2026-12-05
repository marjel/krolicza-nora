import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient();

function requireLocalDatabase(): void {
  const databaseUrl = process.env.DATABASE_URL;
  const hostname = databaseUrl ? new URL(databaseUrl).hostname : '';
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Content seed is restricted to a local database.');
  }
}

type SeedPage = {
  slug: string;
  template?: string;
  eyebrow?: string;
  title: string;
  body: string;
  shortBody?: string;
  longBody?: string;
};

const pages: SeedPage[] = [
  {
    slug: 'home',
    template: 'home',
    eyebrow: 'Kr\u00f3licza Nora',
    title: 'Dobre miejsce dla kr\u00f3lik\u00f3w i ich opiekun\u00f3w',
    body: '<p>Pomagamy kr\u00f3likom, wspieramy odpowiedzialne adopcje i dzielimy si\u0119 wiedz\u0105 o opiece.</p>',
  },
  {
    slug: 'misja',
    eyebrow: 'Kr\u00f3licza Nora',
    title: 'Nasza misja',
    body: '<p>Budujemy miejsce, w kt\u00f3rym dobrostan zwierz\u0105t, rzetelna wiedza i odpowiedzialna adopcja spotykaj\u0105 si\u0119 w jednym serwisie.</p><p>Wspieramy opiekun\u00f3w, domy tymczasowe i organizacje pomagaj\u0105ce kr\u00f3likom.</p>',
  },
  {
    slug: 'fundacja',
    eyebrow: 'Fundacja',
    title: 'Fundacja Kr\u00f3licza Nora',
    body: '<p>Dzia\u0142amy na rzecz kr\u00f3lik\u00f3w potrzebuj\u0105cych leczenia, bezpiecznego domu tymczasowego i odpowiedzialnej adopcji.</p>',
  },
  {
    slug: 'cel',
    eyebrow: 'Fundacja',
    title: 'Cel fundacji',
    body: '<p>Naszym celem jest poprawa dobrostanu kr\u00f3lik\u00f3w poprzez pomoc bezpo\u015bredni\u0105, edukacj\u0119 oraz wsp\u00f3\u0142prac\u0119 z opiekunami i organizacjami.</p>',
  },
  {
    slug: 'o-fundacji',
    eyebrow: 'Fundacja',
    title: 'O fundacji',
    body: '<p>Fundacja Kr\u00f3licza Nora powsta\u0142a z potrzeby stworzenia trwa\u0142ego zaplecza dla ratowania kr\u00f3lik\u00f3w i upowszechniania odpowiedzialnej opieki.</p>',
  },
  {
    slug: 'statut',
    eyebrow: 'Fundacja',
    title: 'Statut',
    body: '<p>W tym miejscu zostanie opublikowany aktualny statut Fundacji Kr\u00f3licza Nora.</p>',
  },
  {
    slug: 'dane',
    eyebrow: 'Fundacja',
    title: 'Dane fundacji',
    body: '<h2>Dane Fundacji Królicza Nora</h2><p><strong>Nazwa:</strong> Fundacja Królicza Nora<br><strong>Forma prawna:</strong> fundacja<br><strong>KRS:</strong> 0001279381 (wpis do rejestru stowarzyszeń i rejestru przedsiębiorców 16 listopada 2026 r.)<br><strong>NIP:</strong> 7831967760<br><strong>REGON:</strong> 546191804</p><p><strong>Adres siedziby:</strong> ul. Strzelecka 29A lok. 39, 61-846 Poznań<br><strong>Adres e-mail:</strong> <a href="mailto:fundacja@krolicza-nora.com.pl">fundacja@krolicza-nora.com.pl</a><br><strong>Strona internetowa:</strong> <a href="https://krolicza-nora.com.pl">krolicza-nora.com.pl</a></p><p><em>Statut, sposób reprezentacji oraz numer rachunku bankowego zostaną opublikowane w tym miejscu.</em></p>',
  },
  {
    slug: 'adopcje',
    eyebrow: 'Fundacja',
    title: 'Kr\u00f3liki do adopcji',
    body: '<p>Aktualne og\u0142oszenia znajdziesz w dziale adopcji. Ka\u017cda adopcja jest poprzedzona rozmow\u0105 i sprawdzeniem warunk\u00f3w przysz\u0142ego domu.</p>',
  },
  {
    slug: 'zwierzaki-na-tymczasie',
    eyebrow: 'Pomoc',
    title: 'Zwierzaki w domach tymczasowych',
    body: '<p>Dom tymczasowy daje uratowanemu zwierz\u0119ciu bezpiecze\u0144stwo, leczenie i czas potrzebny do znalezienia domu sta\u0142ego.</p>',
  },
  {
    slug: 'media-spolecznosciowe',
    eyebrow: 'Aktualno\u015bci',
    title: 'Media spo\u0142eczno\u015bciowe',
    body: '<p>Obserwuj nasze bie\u017c\u0105ce dzia\u0142ania, historie podopiecznych i informacje o zbi\u00f3rkach.</p>',
  },
  {
    slug: 'wideo',
    eyebrow: 'Materia\u0142y',
    title: 'Wideo',
    body: '<p>Tu b\u0119dziemy publikowa\u0107 materia\u0142y edukacyjne dotycz\u0105ce opieki, zdrowia i zachowania kr\u00f3lik\u00f3w.</p>',
  },
  {
    slug: 'kontakt',
    eyebrow: 'Kontakt',
    title: 'Napisz do nas',
    body: '<p>Skontaktuj si\u0119 z nami w sprawie adopcji, pomocy zwierz\u0119ciu lub wsp\u00f3\u0142pracy. Odpowiadamy tak szybko, jak pozwala nam opieka nad podopiecznymi.</p>',
  },
  {
    slug: 'blog',
    template: 'blog',
    eyebrow: 'Kr\u00f3licza Nora',
    title: 'Blog',
    body: '<p>Rzetelna wiedza o opiece, zdrowiu, diecie i odpowiedzialnej adopcji kr\u00f3lik\u00f3w.</p>',
  },
  {
    slug: 'jak-przygotowac-dom-dla-krolika',
    template: 'article',
    eyebrow: 'Opieka',
    title: 'Jak przygotowa\u0107 dom dla kr\u00f3lika',
    shortBody: 'Bezpieczna przestrze\u0144, siano, kuweta i spokojna adaptacja to dobry pocz\u0105tek.',
    body: '<p>Przygotowanie domu zaczyna si\u0119 od zabezpieczenia przewod\u00f3w, ro\u015blin i miejsc, do kt\u00f3rych kr\u00f3lik nie powinien mie\u0107 dost\u0119pu.</p>',
    longBody: '<p>Kr\u00f3lik potrzebuje przestrzeni do swobodnego ruchu, sta\u0142ego dost\u0119pu do siana i wody oraz spokojnego miejsca do odpoczynku.</p><h2>Najwa\u017cniejsze elementy</h2><p>Przygotuj du\u017c\u0105 kuwet\u0119, bezpieczne pod\u0142o\u017ce, miski, pa\u015bnik i kryj\u00f3wk\u0119. Usu\u0144 truj\u0105ce ro\u015bliny i zabezpiecz przewody.</p><h2>Pierwsze dni</h2><p>Pozw\u00f3l zwierz\u0119ciu poznawa\u0107 otoczenie we w\u0142asnym tempie. Nie wymuszaj kontaktu i obserwuj apetyt oraz zachowanie.</p>',
  },
  {
    slug: 'odpowiedzialna-adopcja',
    template: 'article',
    eyebrow: 'Adopcje',
    title: 'Odpowiedzialna adopcja krok po kroku',
    shortBody: 'Adopcja to decyzja na lata, dlatego warto dobrze przygotowa\u0107 dom i wszystkich domownik\u00f3w.',
    body: '<p>Dobra adopcja zaczyna si\u0119 od rozmowy o potrzebach zwierz\u0119cia i mo\u017cliwo\u015bciach przysz\u0142ego opiekuna.</p>',
    longBody: '<p>Przed adopcj\u0105 poznaj potrzeby konkretnego kr\u00f3lika, przygotuj bud\u017cet na leczenie i znajd\u017a lekarza specjalizuj\u0105cego si\u0119 w zaj\u0119czakach.</p><h2>Rozmowa przedadopcyjna</h2><p>Jej celem jest dopasowanie domu do zwierz\u0119cia, a nie ocenianie kandydat\u00f3w. Pytaj o diet\u0119, warunki i proces \u0142\u0105czenia kr\u00f3lik\u00f3w.</p>',
  },
];

const regions = [
  ['dolnoslaskie', 'Dolno\u015bl\u0105skie'],
  ['kujawsko-pomorskie', 'Kujawsko-pomorskie'],
  ['lubelskie', 'Lubelskie'],
  ['lubuskie', 'Lubuskie'],
  ['lodzkie', '\u0141\u00f3dzkie'],
  ['malopolskie', 'Ma\u0142opolskie'],
  ['mazowieckie', 'Mazowieckie'],
  ['opolskie', 'Opolskie'],
  ['podkarpackie', 'Podkarpackie'],
  ['podlaskie', 'Podlaskie'],
  ['pomorskie', 'Pomorskie'],
  ['slaskie', '\u015al\u0105skie'],
  ['swietokrzyskie', '\u015awi\u0119tokrzyskie'],
  ['warminsko-mazurskie', 'Warmi\u0144sko-mazurskie'],
  ['wielkopolskie', 'Wielkopolskie'],
  ['zachodniopomorskie', 'Zachodniopomorskie'],
] as const;

const menu = [
  { key: 'home', label: 'Kr\u00f3licza Nora', path: '/', icon: 'home', area: 'MAIN' as const, position: 10 },
  { key: 'misja', parent: 'home', label: 'Misja', path: '/misja', icon: 'eco', area: 'MAIN' as const, position: 10 },
  { key: 'fundacja', parent: 'home', label: 'Fundacja', path: '/fundacja', icon: 'volunteer_activism', area: 'MAIN' as const, position: 20 },
  { key: 'o-fundacji', parent: 'fundacja', label: 'O fundacji', path: '/fundacja/o-fundacji', icon: 'volunteer_activism', area: 'MAIN' as const, position: 10 },
  { key: 'cel', parent: 'fundacja', label: 'Cel', path: '/fundacja/cel', icon: 'flag', area: 'MAIN' as const, position: 20 },
  { key: 'statut', parent: 'fundacja', label: 'Statut', path: '/fundacja/statut', icon: 'gavel', area: 'MAIN' as const, position: 30 },
  { key: 'dane', parent: 'fundacja', label: 'Dane', path: '/fundacja/dane', icon: 'info', area: 'MAIN' as const, position: 40 },
  { key: 'fundacja-adopcje', parent: 'fundacja', label: 'Kr\u00f3liki do adopcji', path: '/fundacja/adopcje', icon: 'pets', area: 'MAIN' as const, position: 50 },
  { key: 'tymczasy', parent: 'home', label: 'Zwierzaki na tymczasie', path: '/zwierzaki-na-tymczasie', icon: 'pets', area: 'MAIN' as const, position: 30 },
  { key: 'social', parent: 'home', label: 'Media spo\u0142eczno\u015bciowe', path: '/media-spolecznosciowe', icon: 'share', area: 'MAIN' as const, position: 40 },
  { key: 'video', parent: 'home', label: 'Wideo', path: '/wideo', icon: 'smart_display', area: 'MAIN' as const, position: 50 },
  { key: 'contact', parent: 'home', label: 'Kontakt', path: '/kontakt', icon: 'mail', area: 'MAIN' as const, position: 60 },
  { key: 'blog', label: 'Blog', path: '/blog', icon: 'article', area: 'MAIN' as const, position: 20 },
  { key: 'article-home', parent: 'blog', label: 'Jak przygotowa\u0107 dom dla kr\u00f3lika', path: '/blog/jak-przygotowac-dom-dla-krolika', icon: 'article', area: 'MAIN' as const, position: 10 },
  { key: 'article-adoption', parent: 'blog', label: 'Odpowiedzialna adopcja', path: '/blog/odpowiedzialna-adopcja', icon: 'article', area: 'MAIN' as const, position: 20 },
  { key: 'adoptions', label: 'Adopcje/Pomoc', path: '/adopcje', icon: 'favorite', area: 'MAIN' as const, position: 30 },
  { key: 'adoption-list', parent: 'adoptions', label: 'Kr\u00f3liczki do adopcji', path: '/adopcje/kroliczki', icon: 'pets', area: 'MAIN' as const, position: 10 },
  { key: 'adoption-map', parent: 'adoptions', label: 'Wyszukiwarka na mapie', path: '/adopcje/mapa', icon: 'map', area: 'MAIN' as const, position: 20 },
  { key: 'guardian', parent: 'adoptions', label: 'Rejestracja opiekuna', path: '/adopcje/kreator-opiekuna', icon: 'person_add', area: 'MAIN' as const, position: 30 },
  { key: 'account', label: 'Konto', path: '/konto', icon: 'account_circle', area: 'UTILITY' as const, position: 10 },
  { key: 'accessibility', label: 'Dost\u0119pno\u015b\u0107', path: '/dostepnosc', icon: 'accessibility_new', area: 'UTILITY' as const, position: 20 },
];

async function seedPages(): Promise<void> {
  for (const page of pages) {
    const record = await prisma.cmsPage.upsert({
      where: { slug: page.slug },
      update: { template: page.template ?? 'site', isPublished: true },
      create: { slug: page.slug, template: page.template ?? 'site', isPublished: true },
    });

    await prisma.cmsPageTranslation.upsert({
      where: { pageId_language: { pageId: record.id, language: 'pl' } },
      update: {
        eyebrow: page.eyebrow ?? null,
        title: page.title,
        body: page.body,
        shortBody: page.shortBody ?? null,
        longBody: page.longBody ?? null,
      },
      create: {
        pageId: record.id,
        language: 'pl',
        eyebrow: page.eyebrow ?? null,
        title: page.title,
        body: page.body,
        shortBody: page.shortBody ?? null,
        longBody: page.longBody ?? null,
      },
    });
  }

  for (const [slug, label] of [['opieka', 'Opieka'], ['adopcje', 'Adopcje']] as const) {
    await prisma.cmsTag.upsert({ where: { slug }, update: { label }, create: { slug, label } });
  }

  const articleTags = [
    ['jak-przygotowac-dom-dla-krolika', 'opieka'],
    ['odpowiedzialna-adopcja', 'adopcje'],
  ] as const;
  for (const [pageSlug, tagSlug] of articleTags) {
    const [page, tag] = await Promise.all([
      prisma.cmsPage.findUniqueOrThrow({ where: { slug: pageSlug } }),
      prisma.cmsTag.findUniqueOrThrow({ where: { slug: tagSlug } }),
    ]);
    await prisma.cmsPageTag.upsert({
      where: { pageId_tagId: { pageId: page.id, tagId: tag.id } },
      update: {},
      create: { pageId: page.id, tagId: tag.id },
    });
  }
}

async function seedMenu(): Promise<void> {
  const ids = new Map<string, number>();
  for (const item of menu) {
    const existing = await prisma.cmsMenuItem.findFirst({ where: { area: item.area, path: item.path } });
    const data = {
      parentId: item.parent ? ids.get(item.parent) ?? null : null,
      area: item.area,
      label: item.label,
      path: item.path,
      icon: item.icon,
      position: item.position,
      isVisible: true,
    };
    const record = existing
      ? await prisma.cmsMenuItem.update({ where: { id: existing.id }, data })
      : await prisma.cmsMenuItem.create({ data });
    ids.set(item.key, record.id);
    await prisma.cmsMenuItemTranslation.upsert({
      where: { menuItemId_language: { menuItemId: record.id, language: 'pl' } },
      update: { label: item.label },
      create: { menuItemId: record.id, language: 'pl', label: item.label },
    });
  }
}

async function seedAdoptions(): Promise<void> {
  for (const [index, [slug, label]] of regions.entries()) {
    await prisma.region.upsert({
      where: { slug },
      update: { label, position: (index + 1) * 10 },
      create: { slug, label, position: (index + 1) * 10 },
    });
  }

  await prisma.animalOrganization.upsert({
    where: { slug: 'fundacja-kroliczej-nory' },
    update: { isVisible: true },
    create: {
      slug: 'fundacja-kroliczej-nory',
      name: 'Fundacja Kr\u00f3licza Nora',
      shortName: 'Kr\u00f3licza Nora',
      type: 'FOUNDATION',
      acceptsRabbits: true,
      phone: '+48 787 569 833',
      email: 'fundacja@krolicza-nora.com.pl',
      website: 'https://www.facebook.com/kroliczanora',
      street: 'Bli\u017ani\u0105t',
      buildingNo: '14D',
      apartmentNo: '9',
      postalCode: '61-244',
      city: 'Pozna\u0144',
      region: 'wielkopolskie',
      country: 'Polska',
      latitude: 52.3836,
      longitude: 16.9794,
      position: 10,
    },
  });
  await prisma.animalOrganization.upsert({
    where: { slug: 'demo-dom-tymczasowy' },
    update: { isVisible: true },
    create: {
      slug: 'demo-dom-tymczasowy',
      name: 'Przyk\u0142adowy dom tymczasowy',
      type: 'FOSTER_HOME',
      acceptsRabbits: true,
      email: 'kontakt@example.test',
      city: 'Wroc\u0142aw',
      region: 'dolnoslaskie',
      country: 'Polska',
      latitude: 51.1079,
      longitude: 17.0385,
      position: 20,
    },
  });

  const assets = [
    ['demo-jowisz', '/api/uploads/1783338408415-jowisz.jpeg', 'Jowisz'],
    ['demo-julka', '/api/uploads/1783029433578-julka.jpg', 'Julka'],
    ['demo-stokrotka', '/api/uploads/1781879200560-stokrote.jpg', 'Stokrotka'],
  ] as const;
  const assetIds = new Map<string, number>();
  for (const [name, src, alt] of assets) {
    const asset = await prisma.cmsAsset.upsert({
      where: { src },
      update: { name, alt },
      create: { name, src, alt, kind: 'IMAGE' },
    });
    assetIds.set(name, asset.id);
  }

  const listings = [
    {
      slug: 'jowisz-szuka-domu',
      title: 'Jowisz szuka domu',
      organization: 'Fundacja Kr\u00f3licza Nora',
      location: 'Pozna\u0144',
      regionSlug: 'wielkopolskie',
      contactEmail: 'fundacja@krolicza-nora.com.pl',
      contactPhone: '+48 787 569 833',
      rabbit: { name: 'Jowisz', sex: 'MALE' as const, asset: 'demo-jowisz', vaccinated: true, castrated: true, homeType: 'PERMANENT' as const },
    },
    {
      slug: 'julka-szuka-domu',
      title: 'Julka szuka domu',
      organization: 'Fundacja Kr\u00f3licza Nora',
      location: 'Pozna\u0144',
      regionSlug: 'wielkopolskie',
      contactEmail: 'fundacja@krolicza-nora.com.pl',
      contactPhone: '+48 787 569 833',
      rabbit: { name: 'Julka', sex: 'FEMALE' as const, asset: 'demo-julka', vaccinated: true, castrated: false, homeType: 'PERMANENT' as const },
    },
    {
      slug: 'stokrotka-szuka-domu-tymczasowego',
      title: 'Stokrotka szuka domu tymczasowego',
      organization: 'Przyk\u0142adowy dom tymczasowy',
      location: 'Wroc\u0142aw',
      regionSlug: 'dolnoslaskie',
      contactEmail: 'kontakt@example.test',
      contactPhone: null,
      rabbit: { name: 'Stokrotka', sex: 'FEMALE' as const, asset: 'demo-stokrotka', vaccinated: false, castrated: false, homeType: 'TEMPORARY' as const },
    },
  ];

  for (const [position, listing] of listings.entries()) {
    const record = await prisma.adoptionListing.upsert({
      where: { slug: listing.slug },
      update: { isPublished: true },
      create: {
        slug: listing.slug,
        title: listing.title,
        organization: listing.organization,
        location: listing.location,
        regionSlug: listing.regionSlug,
        contactEmail: listing.contactEmail,
        contactPhone: listing.contactPhone,
        position: (position + 1) * 10,
      },
    });
    let rabbit = await prisma.adoptionRabbit.findFirst({ where: { listingId: record.id, name: listing.rabbit.name } });
    if (!rabbit) {
      rabbit = await prisma.adoptionRabbit.create({
        data: {
          listingId: record.id,
          name: listing.rabbit.name,
          sex: listing.rabbit.sex,
          homeType: listing.rabbit.homeType,
          seekingSince: new Date(),
          isVaccinated: listing.rabbit.vaccinated,
          isCastrated: listing.rabbit.castrated,
          description: `${listing.rabbit.name} jest przyk\u0142adowym podopiecznym w lokalnej bazie deweloperskiej.`,
        },
      });
    }
    const assetId = assetIds.get(listing.rabbit.asset);
    if (assetId) {
      const media = await prisma.adoptionRabbitMedia.findFirst({ where: { rabbitId: rabbit.id, assetId } });
      if (!media) {
        await prisma.adoptionRabbitMedia.create({ data: { rabbitId: rabbit.id, assetId, alt: listing.rabbit.name } });
      }
    }
  }
}

/** Social profiles live as sections of the social media page (see migration 20261206090000). */
const socialProfiles = [
  { key: 'facebook', title: 'Facebook', body: '<p>Aktualno\u015bci, interwencje i kr\u00f3liki szukaj\u0105ce domu.</p>', linkLabel: 'Fundacja Kr\u00f3licza Nora', linkUrl: 'https://www.facebook.com/profile.php?id=61571878157420' },
  { key: 'instagram', title: 'Instagram', body: '<p>Zdj\u0119cia i relacje z \u017cycia naszych kr\u00f3lik\u00f3w.</p>', linkLabel: '@kroliczanora2025', linkUrl: 'https://www.instagram.com/kroliczanora2025/' },
  { key: 'youtube', title: 'YouTube', body: '<p>Filmy o opiece nad kr\u00f3likami i naszych podopiecznych.</p>', linkLabel: '@Kr\u00f3liczaNoraPozna\u0144', linkUrl: 'https://www.youtube.com/@Kr%C3%B3liczaNoraPozna%C5%84' },
];

async function seedSocialProfiles(): Promise<void> {
  const page = await prisma.cmsPage.findUnique({ where: { slug: 'media-spolecznosciowe' }, include: { sections: true } });
  if (!page || page.sections.length) return;

  for (const [position, profile] of socialProfiles.entries()) {
    await prisma.cmsSection.create({
      data: {
        pageId: page.id,
        sectionKey: profile.key,
        icon: profile.key,
        position,
        translations: {
          create: { language: 'pl', title: profile.title, body: profile.body, linkLabel: profile.linkLabel, linkUrl: profile.linkUrl },
        },
      },
    });
  }
}

async function main(): Promise<void> {
  requireLocalDatabase();
  await seedPages();
  await seedSocialProfiles();
  await seedMenu();
  await seedAdoptions();
  console.log('Local content seed complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
