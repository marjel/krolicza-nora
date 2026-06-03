CREATE TABLE `CmsAssetFolder` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `parentId` INTEGER NULL,
    `slug` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `CmsAssetFolder_parentId_idx`(`parentId`),
    INDEX `CmsAssetFolder_position_idx`(`position`),
    UNIQUE INDEX `CmsAssetFolder_parentId_slug_key`(`parentId`, `slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `CmsAsset`
    ADD COLUMN `folderId` INTEGER NULL;

CREATE INDEX `CmsAsset_folderId_idx` ON `CmsAsset`(`folderId`);

CREATE TABLE `CmsSectionMedia` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sectionId` INTEGER NOT NULL,
    `assetId` INTEGER NOT NULL,
    `usage` VARCHAR(191) NOT NULL DEFAULT 'BOTH',
    `position` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `CmsSectionMedia_sectionId_idx`(`sectionId`),
    INDEX `CmsSectionMedia_assetId_idx`(`assetId`),
    INDEX `CmsSectionMedia_position_idx`(`position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `CmsAssetFolder`
    ADD CONSTRAINT `CmsAssetFolder_parentId_fkey`
    FOREIGN KEY (`parentId`) REFERENCES `CmsAssetFolder`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `CmsAsset`
    ADD CONSTRAINT `CmsAsset_folderId_fkey`
    FOREIGN KEY (`folderId`) REFERENCES `CmsAssetFolder`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `CmsSectionMedia`
    ADD CONSTRAINT `CmsSectionMedia_sectionId_fkey`
    FOREIGN KEY (`sectionId`) REFERENCES `CmsSection`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `CmsSectionMedia`
    ADD CONSTRAINT `CmsSectionMedia_assetId_fkey`
    FOREIGN KEY (`assetId`) REFERENCES `CmsAsset`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
