CREATE TABLE `AdoptionListing` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `organization` VARCHAR(191) NOT NULL,
  `location` VARCHAR(191) NULL,
  `regionSlug` VARCHAR(191) NULL,
  `contactEmail` VARCHAR(191) NULL,
  `isPublished` BOOLEAN NOT NULL DEFAULT true,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `AdoptionListing_slug_key`(`slug`),
  INDEX `AdoptionListing_isPublished_position_idx`(`isPublished`, `position`),
  INDEX `AdoptionListing_regionSlug_idx`(`regionSlug`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AdoptionRabbit` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `listingId` INTEGER NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `birthDate` DATETIME(3) NULL,
  `sex` ENUM('FEMALE', 'MALE', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
  `isVaccinated` BOOLEAN NOT NULL DEFAULT false,
  `isCastrated` BOOLEAN NOT NULL DEFAULT false,
  `description` LONGTEXT NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `AdoptionRabbit_listingId_position_idx`(`listingId`, `position`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `RabbitDisease` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `RabbitDisease_slug_key`(`slug`),
  INDEX `RabbitDisease_position_idx`(`position`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AdoptionRabbitDisease` (
  `rabbitId` INTEGER NOT NULL,
  `diseaseId` INTEGER NOT NULL,

  INDEX `AdoptionRabbitDisease_diseaseId_idx`(`diseaseId`),
  PRIMARY KEY (`rabbitId`, `diseaseId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AdoptionRabbitMedia` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `rabbitId` INTEGER NOT NULL,
  `assetId` INTEGER NOT NULL,
  `alt` VARCHAR(191) NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `AdoptionRabbitMedia_rabbitId_position_idx`(`rabbitId`, `position`),
  INDEX `AdoptionRabbitMedia_assetId_idx`(`assetId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `AdoptionListing`
  ADD CONSTRAINT `AdoptionListing_regionSlug_fkey`
  FOREIGN KEY (`regionSlug`) REFERENCES `Region`(`slug`)
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `AdoptionRabbit`
  ADD CONSTRAINT `AdoptionRabbit_listingId_fkey`
  FOREIGN KEY (`listingId`) REFERENCES `AdoptionListing`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `AdoptionRabbitDisease`
  ADD CONSTRAINT `AdoptionRabbitDisease_rabbitId_fkey`
  FOREIGN KEY (`rabbitId`) REFERENCES `AdoptionRabbit`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `AdoptionRabbitDisease`
  ADD CONSTRAINT `AdoptionRabbitDisease_diseaseId_fkey`
  FOREIGN KEY (`diseaseId`) REFERENCES `RabbitDisease`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `AdoptionRabbitMedia`
  ADD CONSTRAINT `AdoptionRabbitMedia_rabbitId_fkey`
  FOREIGN KEY (`rabbitId`) REFERENCES `AdoptionRabbit`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `AdoptionRabbitMedia`
  ADD CONSTRAINT `AdoptionRabbitMedia_assetId_fkey`
  FOREIGN KEY (`assetId`) REFERENCES `CmsAsset`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
