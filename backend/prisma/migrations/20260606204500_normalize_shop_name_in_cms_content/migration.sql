UPDATE `CmsMenuItem`
SET `label` = REPLACE(REPLACE(`label`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze');

UPDATE `CmsMenuItemTranslation`
SET `label` = REPLACE(REPLACE(`label`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze')
WHERE `language` <> 'en';

UPDATE `CmsPageTranslation`
SET
  `eyebrow` = REPLACE(REPLACE(`eyebrow`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze'),
  `title` = REPLACE(REPLACE(`title`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze'),
  `body` = REPLACE(REPLACE(`body`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze'),
  `shortBody` = REPLACE(REPLACE(`shortBody`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze'),
  `longBody` = REPLACE(REPLACE(`longBody`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze')
WHERE `language` <> 'en';

UPDATE `CmsSectionTranslation`
SET
  `title` = REPLACE(REPLACE(`title`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze'),
  `body` = REPLACE(REPLACE(`body`, 'Sklep W Króliczej Norze', 'Sklep w Króliczej Norze'), 'W Króliczej Norze', 'Sklep w Króliczej Norze')
WHERE `language` <> 'en';
