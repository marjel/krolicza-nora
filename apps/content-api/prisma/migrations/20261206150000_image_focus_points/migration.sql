-- Crop points (percent from the left/top) for page images and section images.
-- Tiles and covers crop around them; 50/50 = centre, as before.
ALTER TABLE `CmsPage`
  ADD COLUMN `shortImageFocusX` INTEGER NOT NULL DEFAULT 50,
  ADD COLUMN `shortImageFocusY` INTEGER NOT NULL DEFAULT 50,
  ADD COLUMN `mainImageFocusX` INTEGER NOT NULL DEFAULT 50,
  ADD COLUMN `mainImageFocusY` INTEGER NOT NULL DEFAULT 50;

ALTER TABLE `CmsSectionMedia`
  ADD COLUMN `focusX` INTEGER NOT NULL DEFAULT 50,
  ADD COLUMN `focusY` INTEGER NOT NULL DEFAULT 50;
