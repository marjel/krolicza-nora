CREATE TABLE `AnimalOrganization` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `shortName` VARCHAR(191) NULL,
  `krs` VARCHAR(191) NULL,
  `type` ENUM('FOUNDATION', 'ASSOCIATION', 'FOSTER_HOME') NOT NULL DEFAULT 'ASSOCIATION',
  `acceptsRabbits` BOOLEAN NOT NULL DEFAULT false,
  `phone` VARCHAR(191) NULL,
  `email` VARCHAR(191) NULL,
  `website` VARCHAR(191) NULL,
  `street` VARCHAR(191) NULL,
  `buildingNo` VARCHAR(191) NULL,
  `apartmentNo` VARCHAR(191) NULL,
  `postalCode` VARCHAR(191) NULL,
  `city` VARCHAR(191) NULL,
  `region` VARCHAR(191) NULL,
  `country` VARCHAR(191) NULL DEFAULT 'Polska',
  `latitude` DECIMAL(10, 7) NULL,
  `longitude` DECIMAL(10, 7) NULL,
  `isVisible` BOOLEAN NOT NULL DEFAULT true,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE UNIQUE INDEX `AnimalOrganization_slug_key` ON `AnimalOrganization`(`slug`);
CREATE INDEX `AnimalOrganization_type_idx` ON `AnimalOrganization`(`type`);
CREATE INDEX `AnimalOrganization_acceptsRabbits_idx` ON `AnimalOrganization`(`acceptsRabbits`);
CREATE INDEX `AnimalOrganization_region_idx` ON `AnimalOrganization`(`region`);
CREATE INDEX `AnimalOrganization_city_idx` ON `AnimalOrganization`(`city`);
CREATE INDEX `AnimalOrganization_position_idx` ON `AnimalOrganization`(`position`);
