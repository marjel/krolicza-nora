ALTER TABLE `CmsPage`
    ADD COLUMN `shortImageSrc` VARCHAR(191) NULL,
    ADD COLUMN `shortImageAlt` VARCHAR(191) NULL,
    ADD COLUMN `shortImagePosition` ENUM('LEFT', 'RIGHT', 'TOP', 'BOTTOM') NOT NULL DEFAULT 'TOP';

ALTER TABLE `CmsPageTranslation`
    ADD COLUMN `shortBody` TEXT NULL,
    ADD COLUMN `longBody` LONGTEXT NULL;

UPDATE `CmsPageTranslation`
SET `shortBody` = `body`, `longBody` = `body`
WHERE `pageId` IN (SELECT `id` FROM `CmsPage` WHERE `template` = 'article');

CREATE TABLE `ArticleComment` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `articleId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `body` TEXT NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ArticleComment_articleId_status_createdAt_idx`(`articleId`, `status`, `createdAt`),
    INDEX `ArticleComment_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ArticleRating` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `articleId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `value` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ArticleRating_articleId_idx`(`articleId`),
    INDEX `ArticleRating_userId_idx`(`userId`),
    UNIQUE INDEX `ArticleRating_articleId_userId_key`(`articleId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ArticleComment`
    ADD CONSTRAINT `ArticleComment_articleId_fkey`
    FOREIGN KEY (`articleId`) REFERENCES `CmsPage`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT `ArticleComment_userId_fkey`
    FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `ArticleRating`
    ADD CONSTRAINT `ArticleRating_articleId_fkey`
    FOREIGN KEY (`articleId`) REFERENCES `CmsPage`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT `ArticleRating_userId_fkey`
    FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
