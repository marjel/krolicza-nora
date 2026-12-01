-- CreateTable
CREATE TABLE `PetitionDocument` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `petitionId` INTEGER NOT NULL,
    `slug` VARCHAR(80) NOT NULL,
    `kind` ENUM('LEGISLATIVE_DRAFT', 'JUSTIFICATION', 'OTHER') NOT NULL DEFAULT 'OTHER',
    `position` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PetitionDocument_petitionId_position_idx`(`petitionId`, `position`),
    UNIQUE INDEX `PetitionDocument_petitionId_slug_key`(`petitionId`, `slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PetitionDocumentVersion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `documentId` INTEGER NOT NULL,
    `version` INTEGER NOT NULL,
    `title` VARCHAR(300) NOT NULL,
    `statusLabel` VARCHAR(120) NULL,
    `content` LONGTEXT NOT NULL,
    `contentHash` CHAR(64) NULL,
    `pdfPath` VARCHAR(500) NULL,
    `pdfHash` CHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `publishedAt` DATETIME(3) NULL,

    UNIQUE INDEX `PetitionDocumentVersion_documentId_version_key`(`documentId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PetitionDocument` ADD CONSTRAINT `PetitionDocument_petitionId_fkey` FOREIGN KEY (`petitionId`) REFERENCES `Petition`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PetitionDocumentVersion` ADD CONSTRAINT `PetitionDocumentVersion_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `PetitionDocument`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

