ALTER TABLE `merchant_registrations` ADD `details` text;
--> statement-breakpoint
ALTER TABLE `businesses` ADD `pausedAt` timestamp NULL;
--> statement-breakpoint
ALTER TABLE `offers` ADD `remindedAt` timestamp NULL;
--> statement-breakpoint
ALTER TABLE `business_owners` ADD `role` varchar(10) NOT NULL DEFAULT 'owner';
--> statement-breakpoint
CREATE TABLE `business_invites` (
  `id` int AUTO_INCREMENT NOT NULL,
  `businessId` int NOT NULL,
  `email` varchar(320) NOT NULL,
  `tokenHash` varchar(64) NOT NULL,
  `invitedBy` int NOT NULL,
  `expiresAt` timestamp NOT NULL DEFAULT (now()),
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `business_invites_id` PRIMARY KEY(`id`),
  CONSTRAINT `business_invites_token` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE INDEX `business_invites_business` ON `business_invites` (`businessId`);
--> statement-breakpoint
CREATE TABLE `notification_prefs` (
  `userId` int NOT NULL,
  `requests` int NOT NULL DEFAULT 1,
  `moderation` int NOT NULL DEFAULT 1,
  `offerEnding` int NOT NULL DEFAULT 1,
  CONSTRAINT `notification_prefs_userId` PRIMARY KEY(`userId`)
);
