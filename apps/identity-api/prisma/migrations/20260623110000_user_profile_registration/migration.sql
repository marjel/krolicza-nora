UPDATE `User` SET `email` = `username` WHERE `email` IS NULL;

ALTER TABLE `User`
  MODIFY `email` VARCHAR(191) NOT NULL,
  ADD COLUMN `emailConfirmedAt` DATETIME(3) NULL,
  ADD COLUMN `emailConfirmationToken` VARCHAR(191) NULL,
  ADD COLUMN `firstName` VARCHAR(191) NULL,
  ADD COLUMN `lastName` VARCHAR(191) NULL,
  ADD COLUMN `phone` VARCHAR(191) NULL,
  ADD COLUMN `city` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `User_emailConfirmationToken_key` ON `User`(`emailConfirmationToken`);
