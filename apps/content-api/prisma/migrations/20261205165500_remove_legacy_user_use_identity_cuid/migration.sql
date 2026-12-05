-- Drop legacy foreign keys to content-db User table
ALTER TABLE `ArticleComment` DROP FOREIGN KEY `ArticleComment_userId_fkey`;
ALTER TABLE `ArticleCommentVote` DROP FOREIGN KEY `ArticleCommentVote_userId_fkey`;
ALTER TABLE `ArticleRating` DROP FOREIGN KEY `ArticleRating_userId_fkey`;

-- Add author snapshot column on ArticleComment and backfill from legacy User.email local part (avoiding exposing full email)
ALTER TABLE `ArticleComment` ADD COLUMN `author` VARCHAR(191) NOT NULL DEFAULT '';
UPDATE `ArticleComment` ac
  INNER JOIN `User` u ON u.`id` = ac.`userId`
  SET ac.`author` = SUBSTRING_INDEX(u.`email`, '@', 1);

-- Convert userId columns from Int to String (identity-db CUID)
ALTER TABLE `ArticleComment` MODIFY COLUMN `userId` VARCHAR(191) NOT NULL;
ALTER TABLE `ArticleCommentVote` MODIFY COLUMN `userId` VARCHAR(191) NOT NULL;
ALTER TABLE `ArticleRating` MODIFY COLUMN `userId` VARCHAR(191) NOT NULL;

-- Drop legacy User table from content-db (identity-db is now the single user store)
DROP TABLE `User`;
