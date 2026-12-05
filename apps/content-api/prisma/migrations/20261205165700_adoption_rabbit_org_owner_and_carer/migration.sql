-- Drop existing listingId foreign key so listingId can become nullable with ON DELETE SET NULL
ALTER TABLE `AdoptionRabbit` DROP FOREIGN KEY `AdoptionRabbit_listingId_fkey`;

-- Make listingId nullable, add ownerOrganizationId (nullable, no hardcoded numeric default) and carerUserId (identity-db CUID)
ALTER TABLE `AdoptionRabbit`
  MODIFY COLUMN `listingId` INTEGER NULL,
  ADD COLUMN `ownerOrganizationId` INTEGER NULL,
  ADD COLUMN `carerUserId` VARCHAR(191) NULL;

-- Backfill existing rabbits to the foundation organization by slug if it exists
UPDATE `AdoptionRabbit`
  SET `ownerOrganizationId` = (
    SELECT `id` FROM `AnimalOrganization` WHERE `slug` = 'fundacja-kroliczej-nory' LIMIT 1
  )
  WHERE `ownerOrganizationId` IS NULL;

-- Add indexes for organization owner and user carer lookups
CREATE INDEX `AdoptionRabbit_ownerOrganizationId_idx` ON `AdoptionRabbit`(`ownerOrganizationId`);
CREATE INDEX `AdoptionRabbit_carerUserId_idx` ON `AdoptionRabbit`(`carerUserId`);

-- Re-add listingId FK with ON DELETE SET NULL and add ownerOrganizationId FK
ALTER TABLE `AdoptionRabbit`
  ADD CONSTRAINT `AdoptionRabbit_listingId_fkey`
  FOREIGN KEY (`listingId`) REFERENCES `AdoptionListing`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `AdoptionRabbit`
  ADD CONSTRAINT `AdoptionRabbit_ownerOrganizationId_fkey`
  FOREIGN KEY (`ownerOrganizationId`) REFERENCES `AnimalOrganization`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;
