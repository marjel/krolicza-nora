ALTER TABLE `ArticleComment`
  ADD COLUMN `parentId` INTEGER NULL,
  ADD COLUMN `isHidden` BOOLEAN NOT NULL DEFAULT false,
  MODIFY `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'APPROVED';

UPDATE `ArticleComment`
SET `status` = 'APPROVED'
WHERE `status` = 'PENDING';

ALTER TABLE `ArticleComment`
  ADD INDEX `ArticleComment_articleId_isHidden_createdAt_idx`(`articleId`, `isHidden`, `createdAt`),
  ADD INDEX `ArticleComment_parentId_idx`(`parentId`);

ALTER TABLE `ArticleComment`
  ADD CONSTRAINT `ArticleComment_parentId_fkey`
  FOREIGN KEY (`parentId`) REFERENCES `ArticleComment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE `ArticleCommentVote` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `commentId` INTEGER NOT NULL,
  `userId` INTEGER NOT NULL,
  `value` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `ArticleCommentVote_commentId_userId_key`(`commentId`, `userId`),
  INDEX `ArticleCommentVote_commentId_idx`(`commentId`),
  INDEX `ArticleCommentVote_userId_idx`(`userId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ArticleCommentVote`
  ADD CONSTRAINT `ArticleCommentVote_commentId_fkey`
  FOREIGN KEY (`commentId`) REFERENCES `ArticleComment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `ArticleCommentVote`
  ADD CONSTRAINT `ArticleCommentVote_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
