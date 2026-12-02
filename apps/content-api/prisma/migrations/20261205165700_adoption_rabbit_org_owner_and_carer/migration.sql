-- Drop existing listingId foreign key so listingId can become nullable with ON DELETE SET NULL
ALTER TABLE `AdoptionRabbit` DROP FOREIGN KEY `AdoptionRabbit_listingId_fkey`;

-- Make listingId nullable, add ownerOrganizationId (default 1) and carerUserId (identity-db CUID)
ALTER TABLE `AdoptionRabbit`
  MODIFY COLUMN `listingId` INTEGER NULL,
  ADD COLUMN `ownerOrganizationId` INTEGER NULL DEFAULT 1,
  ADD COLUMN `carerUserId` VARCHAR(191) NULL;

-- Ensure existing rows do not violate FK if organization id 1 does not exist yet
UPDATE `AdoptionRabbit`
  SET `ownerOrganizationId` = NULL
  WHERE `ownerOrganizationId` = 1
    AND NOT EXISTS (SELECT 1 FROM `AnimalOrganization` WHERE `id` = 1);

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
