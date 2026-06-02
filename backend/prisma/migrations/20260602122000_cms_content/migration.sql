-- AlterTable
ALTER TABLE `Product`
  ADD COLUMN `slug` VARCHAR(191) NULL,
  ADD COLUMN `categoryId` INTEGER NULL;

UPDATE `Product` SET `slug` = `sku` WHERE `slug` IS NULL;

ALTER TABLE `Product`
  MODIFY `slug` VARCHAR(191) NOT NULL,
  ADD UNIQUE INDEX `Product_slug_key` (`slug`),
  ADD INDEX `Product_categoryId_idx` (`categoryId`);

-- CreateTable
CREATE TABLE `ProductCategory` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `parentId` INTEGER NULL,
  `slug` VARCHAR(191) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `status` ENUM('ACTIVE', 'FUTURE') NOT NULL DEFAULT 'ACTIVE',
  `position` INTEGER NOT NULL DEFAULT 0,
  `isVisible` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `ProductCategory_slug_key` (`slug`),
  INDEX `ProductCategory_parentId_idx` (`parentId`),
  INDEX `ProductCategory_position_idx` (`position`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductCategoryTranslation` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `categoryId` INTEGER NOT NULL,
  `language` VARCHAR(8) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `ProductCategoryTranslation_categoryId_language_key` (`categoryId`, `language`),
  INDEX `ProductCategoryTranslation_language_idx` (`language`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductTranslation` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `productId` INTEGER NOT NULL,
  `language` VARCHAR(8) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `longDescription` TEXT NULL,
  `properties` JSON NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `ProductTranslation_productId_language_key` (`productId`, `language`),
  INDEX `ProductTranslation_language_idx` (`language`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductMedia` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `productId` INTEGER NOT NULL,
  `kind` ENUM('IMAGE', 'VIDEO') NOT NULL DEFAULT 'IMAGE',
  `src` VARCHAR(191) NOT NULL,
  `alt` VARCHAR(191) NOT NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `ProductMedia_productId_idx` (`productId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Tag` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `Tag_slug_key` (`slug`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TagTranslation` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `tagId` INTEGER NOT NULL,
  `language` VARCHAR(8) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `TagTranslation_tagId_language_key` (`tagId`, `language`),
  INDEX `TagTranslation_language_idx` (`language`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductTag` (
  `productId` INTEGER NOT NULL,
  `tagId` INTEGER NOT NULL,

  INDEX `ProductTag_tagId_idx` (`tagId`),
  PRIMARY KEY (`productId`, `tagId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CmsMenuItem` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `parentId` INTEGER NULL,
  `area` ENUM('MAIN', 'UTILITY') NOT NULL DEFAULT 'MAIN',
  `label` VARCHAR(191) NOT NULL,
  `path` VARCHAR(191) NOT NULL,
  `icon` VARCHAR(191) NOT NULL,
  `featured` BOOLEAN NOT NULL DEFAULT false,
  `position` INTEGER NOT NULL DEFAULT 0,
  `isVisible` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `CmsMenuItem_area_position_idx` (`area`, `position`),
  INDEX `CmsMenuItem_parentId_idx` (`parentId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CmsMenuItemTranslation` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `menuItemId` INTEGER NOT NULL,
  `language` VARCHAR(8) NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `CmsMenuItemTranslation_menuItemId_language_key` (`menuItemId`, `language`),
  INDEX `CmsMenuItemTranslation_language_idx` (`language`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CmsPage` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `template` VARCHAR(191) NOT NULL,
  `isPublished` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `CmsPage_slug_key` (`slug`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CmsPageTranslation` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `pageId` INTEGER NOT NULL,
  `language` VARCHAR(8) NOT NULL,
  `eyebrow` VARCHAR(191) NULL,
  `title` VARCHAR(191) NOT NULL,
  `body` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `CmsPageTranslation_pageId_language_key` (`pageId`, `language`),
  INDEX `CmsPageTranslation_language_idx` (`language`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CmsSection` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `pageId` INTEGER NOT NULL,
  `sectionKey` VARCHAR(191) NOT NULL,
  `icon` VARCHAR(191) NULL,
  `position` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `CmsSection_pageId_sectionKey_key` (`pageId`, `sectionKey`),
  INDEX `CmsSection_pageId_position_idx` (`pageId`, `position`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CmsSectionTranslation` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `sectionId` INTEGER NOT NULL,
  `language` VARCHAR(8) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `body` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `CmsSectionTranslation_sectionId_language_key` (`sectionId`, `language`),
  INDEX `CmsSectionTranslation_language_idx` (`language`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Product`
  ADD CONSTRAINT `Product_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `ProductCategory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductCategory`
  ADD CONSTRAINT `ProductCategory_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `ProductCategory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductCategoryTranslation`
  ADD CONSTRAINT `ProductCategoryTranslation_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `ProductCategory`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductTranslation`
  ADD CONSTRAINT `ProductTranslation_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductMedia`
  ADD CONSTRAINT `ProductMedia_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TagTranslation`
  ADD CONSTRAINT `TagTranslation_tagId_fkey` FOREIGN KEY (`tagId`) REFERENCES `Tag`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductTag`
  ADD CONSTRAINT `ProductTag_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `ProductTag_tagId_fkey` FOREIGN KEY (`tagId`) REFERENCES `Tag`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CmsMenuItem`
  ADD CONSTRAINT `CmsMenuItem_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `CmsMenuItem`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CmsMenuItemTranslation`
  ADD CONSTRAINT `CmsMenuItemTranslation_menuItemId_fkey` FOREIGN KEY (`menuItemId`) REFERENCES `CmsMenuItem`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CmsPageTranslation`
  ADD CONSTRAINT `CmsPageTranslation_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `CmsPage`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CmsSection`
  ADD CONSTRAINT `CmsSection_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `CmsPage`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CmsSectionTranslation`
  ADD CONSTRAINT `CmsSectionTranslation_sectionId_fkey` FOREIGN KEY (`sectionId`) REFERENCES `CmsSection`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
