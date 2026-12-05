-- Grant commerce:order and commerce:addresses to all existing users so they retain access to delivery addresses
INSERT IGNORE INTO `UserScope` (`userId`, `scope`)
SELECT `id`, 'commerce:order' FROM `User`;

INSERT IGNORE INTO `UserScope` (`userId`, `scope`)
SELECT `id`, 'commerce:addresses' FROM `User`;
