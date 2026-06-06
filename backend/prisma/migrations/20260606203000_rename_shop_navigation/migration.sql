UPDATE `CmsMenuItem`
SET `label` = 'Sklep w Króliczej Norze'
WHERE `path` = '/sklep';

UPDATE `CmsMenuItemTranslation`
SET `label` = CASE
  WHEN `language` = 'en' THEN 'The Rabbit Burrow Shop'
  ELSE 'Sklep w Króliczej Norze'
END
WHERE `menuItemId` IN (
  SELECT `id`
  FROM `CmsMenuItem`
  WHERE `path` = '/sklep'
);

UPDATE `CmsPageTranslation`
SET `eyebrow` = CASE
  WHEN `language` = 'en' THEN 'The Rabbit Burrow Shop'
  ELSE 'Sklep w Króliczej Norze'
END
WHERE `pageId` IN (
  SELECT `id`
  FROM `CmsPage`
  WHERE `slug` = 'shop'
);
