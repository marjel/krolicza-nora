ALTER TABLE `Product`
  ADD COLUMN `availability` ENUM('AVAILABLE', 'UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE',
  ADD COLUMN `availableImmediately` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `supportsFoundation` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `tags` JSON NULL;

ALTER TABLE `ProductCategory`
  ADD COLUMN `tags` JSON NULL;

ALTER TABLE `ProductCategoryTranslation`
  ADD COLUMN `eyebrow` VARCHAR(191) NULL;
