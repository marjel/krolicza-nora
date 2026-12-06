-- AlterTable
ALTER TABLE `CmsPage`
  ADD COLUMN `facebookPostId` VARCHAR(191) NULL,
  ADD COLUMN `facebookPermalink` VARCHAR(512) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `CmsPage_facebookPostId_key` ON `CmsPage`(`facebookPostId`);
