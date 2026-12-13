CREATE TABLE `prayer_subscriptions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `endpointHash` varchar(64) NOT NULL,
  `endpoint` text NOT NULL,
  `p256dh` varchar(255) NOT NULL,
  `auth` varchar(255) NOT NULL,
  `enabled` int NOT NULL DEFAULT 1,
  `prayers` text NOT NULL,
  `offsetMinutes` int NOT NULL DEFAULT 0,
  `soundEnabled` int NOT NULL DEFAULT 1,
  `locale` varchar(8) NOT NULL DEFAULT 'ar',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `prayer_subscriptions_endpointHash_unique` (`endpointHash`)
);
CREATE TABLE `prayer_notification_claims` (
  `id` int NOT NULL AUTO_INCREMENT,
  `notificationKey` varchar(255) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `prayer_notification_claims_notificationKey_unique` (`notificationKey`)
);
