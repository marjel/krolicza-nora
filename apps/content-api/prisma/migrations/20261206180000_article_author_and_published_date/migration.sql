-- Manual author (e.g. a post moved from Facebook) and a publication date that can be set
-- by hand (older posts). Existing pages keep their creation date as the publication date.
ALTER TABLE `CmsPage`
  ADD COLUMN `author` VARCHAR(191) NULL,
  ADD COLUMN `publishedAt` DATETIME(3) NULL;

UPDATE `CmsPage` SET `publishedAt` = `createdAt` WHERE `publishedAt` IS NULL;
