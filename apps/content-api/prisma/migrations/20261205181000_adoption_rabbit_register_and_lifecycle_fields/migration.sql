-- Add future-compatibility fields for animal-register-db (ar-api) sync,
-- independent animal lifecycle status, permanent rabbit URL slug, and post-adoption media privacy.
ALTER TABLE `AdoptionRabbit`
  ADD COLUMN `registerAnimalId` VARCHAR(191) NULL,
  ADD COLUMN `slug` VARCHAR(191) NULL,
  ADD COLUMN `status` ENUM('DRAFT', 'AVAILABLE', 'IN_ADOPTION', 'TEMPORARILY_UNAVAILABLE', 'ADOPTED', 'RETURNED_FOR_ADOPTION', 'DECEASED') NOT NULL DEFAULT 'AVAILABLE',
  ADD COLUMN `postAdoptionPublic` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `lastVerifiedAt` DATETIME(3) NULL,
  ADD COLUMN `lastSyncedAt` DATETIME(3) NULL;

CREATE UNIQUE INDEX `AdoptionRabbit_registerAnimalId_key` ON `AdoptionRabbit`(`registerAnimalId`);
CREATE UNIQUE INDEX `AdoptionRabbit_slug_key` ON `AdoptionRabbit`(`slug`);
CREATE INDEX `AdoptionRabbit_status_idx` ON `AdoptionRabbit`(`status`);
