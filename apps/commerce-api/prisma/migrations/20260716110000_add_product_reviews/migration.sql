CREATE TABLE `ProductRating` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `productId` INTEGER NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `value` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `ProductRating_productId_userId_key`(`productId`, `userId`),
  INDEX `ProductRating_productId_idx`(`productId`),
  INDEX `ProductRating_userId_idx`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `ProductRating_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ProductComment` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `productId` INTEGER NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `author` VARCHAR(191) NOT NULL,
  `parentId` INTEGER NULL,
  `body` TEXT NOT NULL,
  `isHidden` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `ProductComment_productId_isHidden_createdAt_idx`(`productId`, `isHidden`, `createdAt`),
  INDEX `ProductComment_parentId_idx`(`parentId`),
  INDEX `ProductComment_userId_idx`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `ProductComment_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `ProductComment_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `ProductComment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ProductCommentVote` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `commentId` INTEGER NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `value` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `ProductCommentVote_commentId_userId_key`(`commentId`, `userId`),
  INDEX `ProductCommentVote_commentId_idx`(`commentId`),
  INDEX `ProductCommentVote_userId_idx`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `ProductCommentVote_commentId_fkey` FOREIGN KEY (`commentId`) REFERENCES `ProductComment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
