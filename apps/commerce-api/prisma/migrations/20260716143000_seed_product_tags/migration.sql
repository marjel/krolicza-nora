UPDATE `Product`
SET `tags` = JSON_ARRAY('siano', 'naturalne', 'królik')
WHERE `sku` = 'hay-1' AND (`tags` IS NULL OR JSON_LENGTH(`tags`) = 0);

UPDATE `Product`
SET `tags` = JSON_ARRAY('gałązki', 'jabłoń', 'gryzaki')
WHERE `sku` = 'branches-1' AND (`tags` IS NULL OR JSON_LENGTH(`tags`) = 0);

UPDATE `Product`
SET `tags` = JSON_ARRAY('zioła', 'mieszanka', 'naturalne')
WHERE `sku` = 'herbs-1' AND (`tags` IS NULL OR JSON_LENGTH(`tags`) = 0);

UPDATE `Product`
SET `tags` = JSON_ARRAY('granulat', 'włókno', 'królik')
WHERE `sku` = 'pellets-1' AND (`tags` IS NULL OR JSON_LENGTH(`tags`) = 0);

UPDATE `Product`
SET `tags` = JSON_ARRAY('probiotyk', 'trawienie', 'królik')
WHERE `sku` = 'probiotic-1' AND (`tags` IS NULL OR JSON_LENGTH(`tags`) = 0);
