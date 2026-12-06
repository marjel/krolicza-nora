-- AlterTable
ALTER TABLE `Petition` ADD COLUMN `buttons` JSON NULL;

-- AlterTable
ALTER TABLE `PetitionDocument` ADD COLUMN `label` VARCHAR(80) NULL;

