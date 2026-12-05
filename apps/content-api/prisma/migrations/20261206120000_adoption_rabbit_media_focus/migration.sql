-- Crop point for rabbit photos (percent from the left/top). Tiles crop around it; 50/50 = centre.
ALTER TABLE `AdoptionRabbitMedia`
  ADD COLUMN `focusX` INTEGER NOT NULL DEFAULT 50,
  ADD COLUMN `focusY` INTEGER NOT NULL DEFAULT 50;
