UPDATE `CmsMenuItem` AS `item`
JOIN `CmsMenuItem` AS `home`
  ON `home`.`path` = '/'
  AND `home`.`area` = 'MAIN'
SET
  `item`.`parentId` = `home`.`id`,
  `item`.`position` = CASE
    WHEN `item`.`path` = '/fundacja' THEN 1
    WHEN `item`.`path` = '/kontakt' THEN 5
    ELSE `item`.`position`
  END
WHERE `item`.`path` IN ('/fundacja', '/kontakt');

UPDATE `CmsMenuItem` AS `item`
JOIN `CmsMenuItem` AS `home`
  ON `item`.`parentId` = `home`.`id`
  AND `home`.`path` = '/'
  AND `home`.`area` = 'MAIN'
SET `item`.`position` = CASE `item`.`path`
  WHEN '/misja' THEN 0
  WHEN '/fundacja' THEN 1
  WHEN '/zwierzaki-na-tymczasie' THEN 2
  WHEN '/media-spolecznosciowe' THEN 3
  WHEN '/wideo' THEN 4
  WHEN '/kontakt' THEN 5
  ELSE `item`.`position`
END
WHERE `item`.`path` IN (
  '/misja',
  '/fundacja',
  '/zwierzaki-na-tymczasie',
  '/media-spolecznosciowe',
  '/wideo',
  '/kontakt'
);
