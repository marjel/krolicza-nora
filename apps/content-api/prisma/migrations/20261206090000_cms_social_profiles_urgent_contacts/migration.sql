-- Move the social profiles and the urgent help contacts from frontend code into the CMS.
-- Social profiles become sections of the "media-spolecznosciowe" page
-- (section icon = network, title = name, body = description, button label = handle, button link = profile URL).
-- Urgent contacts become the main buttons of a new "pilna-pomoc" page.
-- Every insert is skipped when the row already exists, so content edited in the CMS is never overwritten.

INSERT INTO `CmsSection` (`pageId`, `sectionKey`, `icon`, `position`, `area`, `updatedAt`)
SELECT p.`id`, s.`sectionKey`, s.`sectionKey`, s.`position`, 'SECTION', NOW(3)
FROM `CmsPage` p
JOIN (
  SELECT 'facebook' AS `sectionKey`, 0 AS `position`
  UNION ALL SELECT 'instagram', 1
  UNION ALL SELECT 'youtube', 2
) s
WHERE p.`slug` = 'media-spolecznosciowe'
  AND NOT EXISTS (
    SELECT 1 FROM `CmsSection` existing
    WHERE existing.`pageId` = p.`id` AND existing.`sectionKey` = s.`sectionKey`
  );

INSERT INTO `CmsSectionTranslation` (`sectionId`, `language`, `title`, `body`, `linkLabel`, `linkUrl`, `updatedAt`)
SELECT section.`id`, t.`language`, t.`title`, t.`body`, t.`linkLabel`, t.`linkUrl`, NOW(3)
FROM `CmsSection` section
JOIN `CmsPage` p ON p.`id` = section.`pageId` AND p.`slug` = 'media-spolecznosciowe'
JOIN (
  SELECT 'facebook' AS `sectionKey`, 'pl' AS `language`, 'Facebook' AS `title`,
    '<p>Aktualności, interwencje i króliki szukające domu.</p>' AS `body`,
    'Fundacja Królicza Nora' AS `linkLabel`, 'https://www.facebook.com/profile.php?id=61571878157420' AS `linkUrl`
  UNION ALL SELECT 'facebook', 'en', 'Facebook',
    '<p>News, interventions and rabbits looking for a home.</p>',
    'Fundacja Królicza Nora', 'https://www.facebook.com/profile.php?id=61571878157420'
  UNION ALL SELECT 'instagram', 'pl', 'Instagram',
    '<p>Zdjęcia i relacje z życia naszych królików.</p>',
    '@kroliczanora2025', 'https://www.instagram.com/kroliczanora2025/'
  UNION ALL SELECT 'instagram', 'en', 'Instagram',
    '<p>Photos and stories from the lives of our rabbits.</p>',
    '@kroliczanora2025', 'https://www.instagram.com/kroliczanora2025/'
  UNION ALL SELECT 'youtube', 'pl', 'YouTube',
    '<p>Filmy o opiece nad królikami i naszych podopiecznych.</p>',
    '@KróliczaNoraPoznań', 'https://www.youtube.com/@Kr%C3%B3liczaNoraPozna%C5%84'
  UNION ALL SELECT 'youtube', 'en', 'YouTube',
    '<p>Videos about rabbit care and the rabbits we look after.</p>',
    '@KróliczaNoraPoznań', 'https://www.youtube.com/@Kr%C3%B3liczaNoraPozna%C5%84'
) t ON t.`sectionKey` = section.`sectionKey`
WHERE NOT EXISTS (
  SELECT 1 FROM `CmsSectionTranslation` existing
  WHERE existing.`sectionId` = section.`id` AND existing.`language` = t.`language`
);

INSERT INTO `CmsPage` (`slug`, `template`, `isPublished`, `updatedAt`)
SELECT 'pilna-pomoc', 'site', true, NOW(3) FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `CmsPage` WHERE `slug` = 'pilna-pomoc');

INSERT INTO `CmsPageTranslation` (`pageId`, `language`, `eyebrow`, `title`, `body`, `buttons`, `updatedAt`)
SELECT p.`id`, t.`language`, t.`eyebrow`, t.`title`, t.`body`, CAST(t.`buttons` AS JSON), NOW(3)
FROM `CmsPage` p
JOIN (
  SELECT 'pl' AS `language`, 'Królik w potrzebie?' AS `eyebrow`, 'Pilna pomoc' AS `title`,
    '<p>Doradzimy i pomożemy w interwencji lub złapaniu królika w Wielkopolsce. Zadzwoń albo napisz do nas.</p>' AS `body`,
    '[{"label":"+48 787 569 833","url":"tel:+48787569833"},{"label":"interwencje@krolicza-nora.com.pl","url":"mailto:interwencje@krolicza-nora.com.pl"}]' AS `buttons`
  UNION ALL SELECT 'en', 'A rabbit in need?', 'Urgent help',
    '<p>We advise and help with interventions and capturing rabbits in Wielkopolska. Call or write to us.</p>',
    '[{"label":"+48 787 569 833","url":"tel:+48787569833"},{"label":"interwencje@krolicza-nora.com.pl","url":"mailto:interwencje@krolicza-nora.com.pl"}]'
) t
WHERE p.`slug` = 'pilna-pomoc'
  AND NOT EXISTS (
    SELECT 1 FROM `CmsPageTranslation` existing
    WHERE existing.`pageId` = p.`id` AND existing.`language` = t.`language`
  );
