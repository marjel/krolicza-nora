-- Rabbit registry: the adoption list becomes a registry with four tabs
-- (Do adopcji, Stali mieszkańcy Nory, Spoza Nory, Znalazły dom).

ALTER TABLE `AdoptionListing`
  ADD COLUMN `section` ENUM('ADOPTION', 'RESIDENT', 'OUTSIDE', 'ADOPTED') NOT NULL DEFAULT 'ADOPTION',
  ADD COLUMN `availableFrom` DATETIME(3) NULL,
  ADD COLUMN `availabilityNote` VARCHAR(191) NULL,
  ADD COLUMN `adoptedAt` DATETIME(3) NULL,
  ADD COLUMN `adoptedNote` TEXT NULL,
  ADD COLUMN `facebookUrl` VARCHAR(191) NULL;

CREATE INDEX `AdoptionListing_section_idx` ON `AdoptionListing`(`section`);

ALTER TABLE `AdoptionRabbit`
  ADD COLUMN `story` LONGTEXT NULL,
  ADD COLUMN `traits` JSON NULL,
  ADD COLUMN `funFacts` LONGTEXT NULL,
  ADD COLUMN `favoriteTreat` VARCHAR(191) NULL;

CREATE TABLE `AdoptionListingUpdate` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `listingId` INTEGER NOT NULL,
  `publishedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `body` TEXT NOT NULL,
  `assetId` INTEGER NULL,
  `focusX` INTEGER NOT NULL DEFAULT 50,
  `focusY` INTEGER NOT NULL DEFAULT 50,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `AdoptionListingUpdate_listingId_publishedAt_idx`(`listingId`, `publishedAt`),
  INDEX `AdoptionListingUpdate_assetId_idx`(`assetId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `AdoptionListingUpdate`
  ADD CONSTRAINT `AdoptionListingUpdate_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `AdoptionListing`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AdoptionListingUpdate`
  ADD CONSTRAINT `AdoptionListingUpdate_assetId_fkey` FOREIGN KEY (`assetId`) REFERENCES `CmsAsset`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Every rabbit on the site before the registry has already found a home (decided 2026-12-12).
UPDATE `AdoptionListing` SET `section` = 'ADOPTED';
UPDATE `AdoptionRabbit` SET `status` = 'ADOPTED' WHERE `listingId` IS NOT NULL AND `status` <> 'DECEASED';

-- Tab labels and intros live in the CMS page "rejestr-krolikow":
-- page eyebrow/title/body = page header, sections = tabs (title = tab label, body = intro).
-- Inserts are skipped when the rows exist, so edits made in the CMS are never overwritten.
INSERT INTO `CmsPage` (`slug`, `template`, `isPublished`, `updatedAt`)
SELECT 'rejestr-krolikow', 'site', true, NOW(3) FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `CmsPage` WHERE `slug` = 'rejestr-krolikow');

INSERT INTO `CmsPageTranslation` (`pageId`, `language`, `eyebrow`, `title`, `body`, `updatedAt`)
SELECT p.`id`, t.`language`, t.`eyebrow`, t.`title`, t.`body`, NOW(3)
FROM `CmsPage` p
JOIN (
  SELECT 'pl' AS `language`, 'Adopcje' AS `eyebrow`, 'Króliczki' AS `title`,
    '<p>Poznaj króliki szukające domu, mieszkańców Nory i tych, którzy już znaleźli swoje miejsce.</p>' AS `body`
  UNION ALL SELECT 'en', 'Adoptions', 'Rabbits',
    '<p>Meet rabbits looking for a home, the residents of the Burrow and those who have already found their place.</p>'
) t
WHERE p.`slug` = 'rejestr-krolikow'
  AND NOT EXISTS (
    SELECT 1 FROM `CmsPageTranslation` existing
    WHERE existing.`pageId` = p.`id` AND existing.`language` = t.`language`
  );

INSERT INTO `CmsSection` (`pageId`, `sectionKey`, `position`, `area`, `updatedAt`)
SELECT p.`id`, s.`sectionKey`, s.`position`, 'SECTION', NOW(3)
FROM `CmsPage` p
JOIN (
  SELECT 'do-adopcji' AS `sectionKey`, 0 AS `position`
  UNION ALL SELECT 'mieszkancy', 1
  UNION ALL SELECT 'spoza-nory', 2
  UNION ALL SELECT 'znalazly-dom', 3
) s
WHERE p.`slug` = 'rejestr-krolikow'
  AND NOT EXISTS (
    SELECT 1 FROM `CmsSection` existing
    WHERE existing.`pageId` = p.`id` AND existing.`sectionKey` = s.`sectionKey`
  );

INSERT INTO `CmsSectionTranslation` (`sectionId`, `language`, `title`, `body`, `updatedAt`)
SELECT section.`id`, t.`language`, t.`title`, t.`body`, NOW(3)
FROM `CmsSection` section
JOIN `CmsPage` p ON p.`id` = section.`pageId` AND p.`slug` = 'rejestr-krolikow'
JOIN (
  SELECT 'do-adopcji' AS `sectionKey`, 'pl' AS `language`, 'Do adopcji' AS `title`,
    '<p>Króliczki z Króliczej Nory, które szukają domu. Niektóre będą gotowe do adopcji za jakiś czas – możesz już teraz przygotować się na ich przyjęcie.</p>' AS `body`
  UNION ALL SELECT 'do-adopcji', 'en', 'For adoption',
    '<p>Rabbits from Królicza Nora looking for a home. Some will be ready a little later – you can start preparing now.</p>'
  UNION ALL SELECT 'mieszkancy', 'pl', 'Stali mieszkańcy Nory',
    '<p>Króliki, które zostają z nami na zawsze. Znacie je z Facebooka – tu poznacie ich historie i charaktery.</p>'
  UNION ALL SELECT 'mieszkancy', 'en', 'Permanent residents',
    '<p>Rabbits who stay with us for good. You know them from Facebook – here are their stories and personalities.</p>'
  UNION ALL SELECT 'spoza-nory', 'pl', 'Spoza Nory',
    '<p>Króliki pod opieką innych fundacji i domów tymczasowych. W sprawie adopcji kontaktuj się bezpośrednio z ich opiekunami.</p>'
  UNION ALL SELECT 'spoza-nory', 'en', 'Outside the Burrow',
    '<p>Rabbits cared for by other foundations and foster homes. Contact their carers directly about adoption.</p>'
  UNION ALL SELECT 'znalazly-dom', 'pl', 'Znalazły dom',
    '<p>Króliki, które już mają swój dom. Co jakiś czas dzielimy się wieściami, co u nich słychać.</p>'
  UNION ALL SELECT 'znalazly-dom', 'en', 'Found a home',
    '<p>Rabbits who already have a home. From time to time we share news about how they are doing.</p>'
) t ON t.`sectionKey` = section.`sectionKey`
WHERE NOT EXISTS (
  SELECT 1 FROM `CmsSectionTranslation` existing
  WHERE existing.`sectionId` = section.`id` AND existing.`language` = t.`language`
);

-- The page lists residents and adopted rabbits too, so "Króliczki do adopcji" becomes "Króliczki".
-- Only the untouched default label is renamed; a label already changed in the CMS stays.
UPDATE `CmsMenuItem`
SET `label` = 'Króliczki', `updatedAt` = NOW(3)
WHERE `path` = '/adopcje/kroliczki' AND `label` = 'Króliczki do adopcji';

UPDATE `CmsMenuItemTranslation` t
JOIN `CmsMenuItem` m ON m.`id` = t.`menuItemId`
SET t.`label` = 'Króliczki', t.`updatedAt` = NOW(3)
WHERE m.`path` = '/adopcje/kroliczki' AND t.`language` = 'pl' AND t.`label` = 'Króliczki do adopcji';
