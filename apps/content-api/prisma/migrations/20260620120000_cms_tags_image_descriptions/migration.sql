ALTER TABLE `CmsPage`
  ADD COLUMN `mainImageDescription` VARCHAR(191) NULL,
  ADD COLUMN `shortImageDescription` VARCHAR(191) NULL;

ALTER TABLE `CmsSectionMedia`
  ADD COLUMN `description` VARCHAR(191) NULL;

CREATE TABLE `Region` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `Region_slug_key`(`slug`),
  INDEX `Region_position_idx`(`position`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CmsTag` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `group` VARCHAR(191) NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `CmsTag_slug_key`(`slug`),
  INDEX `CmsTag_group_position_idx`(`group`, `position`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CmsPageTag` (
  `pageId` INTEGER NOT NULL,
  `tagId` INTEGER NOT NULL,
  INDEX `CmsPageTag_tagId_idx`(`tagId`),
  PRIMARY KEY (`pageId`, `tagId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `CmsPageTag`
  ADD CONSTRAINT `CmsPageTag_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `CmsPage`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `CmsPageTag`
  ADD CONSTRAINT `CmsPageTag_tagId_fkey` FOREIGN KEY (`tagId`) REFERENCES `CmsTag`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO `Region` (`slug`, `label`, `position`, `updatedAt`) VALUES
  ('dolnoslaskie', 'Dolnośląskie', 10, CURRENT_TIMESTAMP(3)),
  ('kujawsko-pomorskie', 'Kujawsko-pomorskie', 20, CURRENT_TIMESTAMP(3)),
  ('lubelskie', 'Lubelskie', 30, CURRENT_TIMESTAMP(3)),
  ('lubuskie', 'Lubuskie', 40, CURRENT_TIMESTAMP(3)),
  ('lodzkie', 'Łódzkie', 50, CURRENT_TIMESTAMP(3)),
  ('malopolskie', 'Małopolskie', 60, CURRENT_TIMESTAMP(3)),
  ('mazowieckie', 'Mazowieckie', 70, CURRENT_TIMESTAMP(3)),
  ('opolskie', 'Opolskie', 80, CURRENT_TIMESTAMP(3)),
  ('podkarpackie', 'Podkarpackie', 90, CURRENT_TIMESTAMP(3)),
  ('podlaskie', 'Podlaskie', 100, CURRENT_TIMESTAMP(3)),
  ('pomorskie', 'Pomorskie', 110, CURRENT_TIMESTAMP(3)),
  ('slaskie', 'Śląskie', 120, CURRENT_TIMESTAMP(3)),
  ('swietokrzyskie', 'Świętokrzyskie', 130, CURRENT_TIMESTAMP(3)),
  ('warminsko-mazurskie', 'Warmińsko-mazurskie', 140, CURRENT_TIMESTAMP(3)),
  ('wielkopolskie', 'Wielkopolskie', 150, CURRENT_TIMESTAMP(3)),
  ('zachodniopomorskie', 'Zachodniopomorskie', 160, CURRENT_TIMESTAMP(3));

INSERT INTO `CmsTag` (`slug`, `label`, `group`, `position`, `updatedAt`) VALUES
  ('kroliki', 'Króliki', 'topic', 10, CURRENT_TIMESTAMP(3)),
  ('zwierzeta', 'Zwierzęta', 'topic', 20, CURRENT_TIMESTAMP(3)),
  ('ludzie', 'Ludzie', 'topic', 30, CURRENT_TIMESTAMP(3)),
  ('zdrowie', 'Zdrowie', 'topic', 40, CURRENT_TIMESTAMP(3)),
  ('filozofia', 'Filozofia', 'topic', 50, CURRENT_TIMESTAMP(3)),
  ('prawo', 'Prawo', 'topic', 60, CURRENT_TIMESTAMP(3)),
  ('adopcje', 'Adopcje', 'topic', 70, CURRENT_TIMESTAMP(3)),
  ('dieta', 'Dieta', 'topic', 80, CURRENT_TIMESTAMP(3)),
  ('laczenie', 'Łączenie', 'topic', 90, CURRENT_TIMESTAMP(3)),
  ('kastracja', 'Kastracja', 'topic', 100, CURRENT_TIMESTAMP(3)),
  ('hodowle', 'Hodowle', 'topic', 110, CURRENT_TIMESTAMP(3)),
  ('prawa-zwierzat', 'Prawa zwierząt', 'topic', 120, CURRENT_TIMESTAMP(3)),
  ('ptaki', 'Ptaki', 'topic', 130, CURRENT_TIMESTAMP(3)),
  ('papugi', 'Papugi', 'topic', 140, CURRENT_TIMESTAMP(3)),
  ('kawie-domowe', 'Kawie domowe', 'topic', 150, CURRENT_TIMESTAMP(3)),
  ('szynszyle', 'Szynszyle', 'topic', 160, CURRENT_TIMESTAMP(3)),
  ('krolik', 'Królik', 'topic', 170, CURRENT_TIMESTAMP(3)),
  ('sklep', 'Sklep', 'topic', 180, CURRENT_TIMESTAMP(3)),
  ('fundacja', 'Fundacja', 'topic', 190, CURRENT_TIMESTAMP(3)),
  ('maczus', 'Maczuś', 'topic', 200, CURRENT_TIMESTAMP(3)),
  ('siano', 'Siano', 'topic', 210, CURRENT_TIMESTAMP(3)),
  ('filmy', 'Filmy', 'topic', 220, CURRENT_TIMESTAMP(3)),
  ('facebook', 'Facebook', 'topic', 230, CURRENT_TIMESTAMP(3)),
  ('polska', 'Polska', 'topic', 240, CURRENT_TIMESTAMP(3)),
  ('europa', 'Europa', 'topic', 250, CURRENT_TIMESTAMP(3)),
  ('dolnoslaskie', 'Dolnośląskie', 'region', 300, CURRENT_TIMESTAMP(3)),
  ('kujawsko-pomorskie', 'Kujawsko-pomorskie', 'region', 310, CURRENT_TIMESTAMP(3)),
  ('lubelskie', 'Lubelskie', 'region', 320, CURRENT_TIMESTAMP(3)),
  ('lubuskie', 'Lubuskie', 'region', 330, CURRENT_TIMESTAMP(3)),
  ('lodzkie', 'Łódzkie', 'region', 340, CURRENT_TIMESTAMP(3)),
  ('malopolskie', 'Małopolskie', 'region', 350, CURRENT_TIMESTAMP(3)),
  ('mazowieckie', 'Mazowieckie', 'region', 360, CURRENT_TIMESTAMP(3)),
  ('opolskie', 'Opolskie', 'region', 370, CURRENT_TIMESTAMP(3)),
  ('podkarpackie', 'Podkarpackie', 'region', 380, CURRENT_TIMESTAMP(3)),
  ('podlaskie', 'Podlaskie', 'region', 390, CURRENT_TIMESTAMP(3)),
  ('pomorskie', 'Pomorskie', 'region', 400, CURRENT_TIMESTAMP(3)),
  ('slaskie', 'Śląskie', 'region', 410, CURRENT_TIMESTAMP(3)),
  ('swietokrzyskie', 'Świętokrzyskie', 'region', 420, CURRENT_TIMESTAMP(3)),
  ('warminsko-mazurskie', 'Warmińsko-mazurskie', 'region', 430, CURRENT_TIMESTAMP(3)),
  ('wielkopolskie', 'Wielkopolskie', 'region', 440, CURRENT_TIMESTAMP(3)),
  ('zachodniopomorskie', 'Zachodniopomorskie', 'region', 450, CURRENT_TIMESTAMP(3));
