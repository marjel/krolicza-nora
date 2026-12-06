-- CreateTable
CREATE TABLE `CmsAuditLog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `actorUserId` VARCHAR(64) NULL,
    `actorName` VARCHAR(120) NOT NULL,
    `action` VARCHAR(80) NOT NULL,
    `entityType` VARCHAR(64) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `summary` VARCHAR(512) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CmsAuditLog_createdAt_idx`(`createdAt`),
    INDEX `CmsAuditLog_entityType_idx`(`entityType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
