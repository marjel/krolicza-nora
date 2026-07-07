SET @adoption_listing_contact_phone_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'AdoptionListing'
    AND COLUMN_NAME = 'contactPhone'
);

SET @adoption_listing_contact_phone_sql = IF(
  @adoption_listing_contact_phone_exists = 0,
  'ALTER TABLE `AdoptionListing` ADD COLUMN `contactPhone` VARCHAR(191) NULL',
  'SELECT 1'
);

PREPARE adoption_listing_contact_phone_stmt FROM @adoption_listing_contact_phone_sql;
EXECUTE adoption_listing_contact_phone_stmt;
DEALLOCATE PREPARE adoption_listing_contact_phone_stmt;
