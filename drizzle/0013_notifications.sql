ALTER TABLE `notifications` ADD `kind` varchar(40);
--> statement-breakpoint
ALTER TABLE `notifications` ADD `url` varchar(500);
--> statement-breakpoint
ALTER TABLE `offers` ADD `notifiedAt` timestamp NULL;
--> statement-breakpoint
UPDATE `offers` SET `notifiedAt` = NOW() WHERE `notifiedAt` IS NULL;
--> statement-breakpoint
ALTER TABLE `alert_subscriptions` ADD `token` varchar(64);
--> statement-breakpoint
ALTER TABLE `alert_subscriptions` ADD `confirmedAt` timestamp NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX `alert_subscriptions_token_unique` ON `alert_subscriptions` (`token`);
--> statement-breakpoint
CREATE TABLE `push_devices` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `endpointHash` varchar(64) NOT NULL,
  `endpoint` text NOT NULL,
  `p256dh` varchar(255) NOT NULL,
  `auth` varchar(255) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `push_devices_id` PRIMARY KEY(`id`),
  CONSTRAINT `push_devices_endpointHash_unique` UNIQUE(`endpointHash`)
);
