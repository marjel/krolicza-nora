ALTER TABLE `CmsPage`
  ADD COLUMN `slideshowEnabled` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `slideshow` JSON NULL;
