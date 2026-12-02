-- Add explicit opt-in timestamp for social platform participation (disabled by default)
ALTER TABLE `User` ADD COLUMN `socialTermsAcceptedAt` DATETIME(3) NULL;
