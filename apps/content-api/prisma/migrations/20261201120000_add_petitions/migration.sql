-- CreateTable
CREATE TABLE `Petition` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(160) NOT NULL,
    `status` ENUM('DRAFT', 'ACTIVE', 'CLOSED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `currentVersionId` INTEGER NULL,
    `coverImageUrl` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `publishedAt` DATETIME(3) NULL,
    `closedAt` DATETIME(3) NULL,
    `proceedingsEndedAt` DATETIME(3) NULL,

    UNIQUE INDEX `Petition_slug_key`(`slug`),
    UNIQUE INDEX `Petition_currentVersionId_key`(`currentVersionId`),
    INDEX `Petition_status_publishedAt_idx`(`status`, `publishedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionVersion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `petitionId` INTEGER NOT NULL,
    `version` INTEGER NOT NULL,
    `title` VARCHAR(300) NOT NULL,
    `summary` TEXT NOT NULL,
    `content` LONGTEXT NOT NULL,
    `contentHash` CHAR(64) NULL,
    `pdfPath` VARCHAR(500) NULL,
    `pdfHash` CHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `publishedAt` DATETIME(3) NULL,

    UNIQUE INDEX `PetitionVersion_petitionId_version_key`(`petitionId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionRecipient` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `petitionVersionId` INTEGER NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,
    `name` VARCHAR(300) NOT NULL,
    `description` TEXT NULL,
    `address` VARCHAR(500) NULL,
    `websiteUrl` VARCHAR(500) NULL,

    INDEX `PetitionRecipient_petitionVersionId_position_idx`(`petitionVersionId`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionSignature` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `petitionVersionId` INTEGER NOT NULL,
    `firstName` VARCHAR(100) NOT NULL,
    `lastName` VARCHAR(100) NOT NULL,
    `emailEncrypted` VARCHAR(1024) NOT NULL,
    `emailKey` CHAR(64) NOT NULL,
    `city` VARCHAR(120) NULL,
    `countryCode` CHAR(2) NULL,
    `status` ENUM('PENDING', 'CONFIRMED', 'WITHDRAWN', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
    `privacyNoticeVersion` VARCHAR(20) NOT NULL,
    `supportDeclaredAt` DATETIME(3) NOT NULL,
    `adultDeclaredAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `confirmedAt` DATETIME(3) NULL,
    `withdrawnAt` DATETIME(3) NULL,

    INDEX `PetitionSignature_petitionVersionId_status_confirmedAt_idx`(`petitionVersionId`, `status`, `confirmedAt`),
    INDEX `PetitionSignature_status_createdAt_idx`(`status`, `createdAt`),
    UNIQUE INDEX `PetitionSignature_petitionVersionId_emailKey_key`(`petitionVersionId`, `emailKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionConsentNotice` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kind` ENUM('PRIVACY_NOTICE', 'PROCESSING_CONSENT', 'UPDATES_CONSENT') NOT NULL,
    `version` VARCHAR(20) NOT NULL,
    `text` LONGTEXT NOT NULL,
    `textHash` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `publishedAt` DATETIME(3) NULL,

    UNIQUE INDEX `PetitionConsentNotice_kind_version_key`(`kind`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionConsent` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `signatureId` INTEGER NOT NULL,
    `type` ENUM('PROCESSING', 'UPDATES') NOT NULL,
    `noticeVersion` VARCHAR(20) NOT NULL,
    `textHash` CHAR(64) NOT NULL,
    `grantedAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,

    INDEX `PetitionConsent_signatureId_type_idx`(`signatureId`, `type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionToken` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `signatureId` INTEGER NOT NULL,
    `purpose` ENUM('CONFIRM', 'WITHDRAW', 'UNSUBSCRIBE') NOT NULL,
    `tokenHash` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,

    UNIQUE INDEX `PetitionToken_tokenHash_key`(`tokenHash`),
    INDEX `PetitionToken_signatureId_purpose_idx`(`signatureId`, `purpose`),
    INDEX `PetitionToken_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionMailOutbox` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `signatureId` INTEGER NOT NULL,
    `template` ENUM('CONFIRM_SIGNATURE', 'WITHDRAW_SIGNATURE') NOT NULL,
    `payloadEncrypted` TEXT NOT NULL,
    `status` ENUM('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `nextAttemptAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastError` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `sentAt` DATETIME(3) NULL,

    INDEX `PetitionMailOutbox_status_nextAttemptAt_idx`(`status`, `nextAttemptAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionAudit` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `actorId` VARCHAR(100) NULL,
    `action` VARCHAR(80) NOT NULL,
    `entityType` VARCHAR(40) NOT NULL,
    `entityId` INTEGER NULL,
    `metadata` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PetitionAudit_entityType_entityId_idx`(`entityType`, `entityId`),
    INDEX `PetitionAudit_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionErasure` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `signatureId` INTEGER NOT NULL,
    `reason` VARCHAR(40) NOT NULL,
    `erasedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PetitionErasure_erasedAt_idx`(`erasedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Petition` ADD CONSTRAINT `Petition_currentVersionId_fkey` FOREIGN KEY (`currentVersionId`) REFERENCES `PetitionVersion`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PetitionVersion` ADD CONSTRAINT `PetitionVersion_petitionId_fkey` FOREIGN KEY (`petitionId`) REFERENCES `Petition`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PetitionRecipient` ADD CONSTRAINT `PetitionRecipient_petitionVersionId_fkey` FOREIGN KEY (`petitionVersionId`) REFERENCES `PetitionVersion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PetitionSignature` ADD CONSTRAINT `PetitionSignature_petitionVersionId_fkey` FOREIGN KEY (`petitionVersionId`) REFERENCES `PetitionVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PetitionConsent` ADD CONSTRAINT `PetitionConsent_signatureId_fkey` FOREIGN KEY (`signatureId`) REFERENCES `PetitionSignature`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PetitionToken` ADD CONSTRAINT `PetitionToken_signatureId_fkey` FOREIGN KEY (`signatureId`) REFERENCES `PetitionSignature`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PetitionMailOutbox` ADD CONSTRAINT `PetitionMailOutbox_signatureId_fkey` FOREIGN KEY (`signatureId`) REFERENCES `PetitionSignature`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

