-- Add member assignments linking identity-db user CUIDs to AnimalOrganization
CREATE TABLE `AnimalOrganizationMember` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `organizationId` INTEGER NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL DEFAULT 'MEMBER',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AnimalOrganizationMember_organizationId_idx`(`organizationId`),
    INDEX `AnimalOrganizationMember_userId_idx`(`userId`),
    UNIQUE INDEX `AnimalOrganizationMember_organizationId_userId_key`(`organizationId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `AnimalOrganizationMember`
  ADD CONSTRAINT `AnimalOrganizationMember_organizationId_fkey`
  FOREIGN KEY (`organizationId`) REFERENCES `AnimalOrganization`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
