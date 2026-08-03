ALTER TABLE `Order`
  ADD COLUMN `customerEmail` VARCHAR(191) NULL,
  ADD COLUMN `customer` JSON NULL,
  ADD COLUMN `delivery` JSON NULL,
  ADD COLUMN `deliveryCents` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `paymentMethod` VARCHAR(191) NULL,
  ADD COLUMN `acceptedTermsAt` DATETIME(3) NULL;

UPDATE `Order` SET
  `customerEmail` = '',
  `customer` = JSON_OBJECT(),
  `delivery` = JSON_OBJECT(),
  `paymentMethod` = 'TRANSFER',
  `acceptedTermsAt` = `createdAt`
WHERE `customerEmail` IS NULL;

ALTER TABLE `Order`
  MODIFY `customerEmail` VARCHAR(191) NOT NULL,
  MODIFY `customer` JSON NOT NULL,
  MODIFY `delivery` JSON NOT NULL,
  MODIFY `paymentMethod` VARCHAR(191) NOT NULL,
  MODIFY `acceptedTermsAt` DATETIME(3) NOT NULL;

ALTER TABLE `Payment`
  MODIFY `provider` ENUM('P24', 'PAYU', 'STRIPE', 'BLIK', 'CARD', 'TRANSFER', 'COD') NOT NULL;
