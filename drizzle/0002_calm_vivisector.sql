CREATE TABLE `prayer_notification_claims` (
	`id` int AUTO_INCREMENT NOT NULL,
	`notificationKey` varchar(255) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `prayer_notification_claims_id` PRIMARY KEY(`id`),
	CONSTRAINT `prayer_notification_claims_notificationKey_unique` UNIQUE(`notificationKey`)
);
--> statement-breakpoint
CREATE TABLE `prayer_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`endpointHash` varchar(64) NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` varchar(255) NOT NULL,
	`auth` varchar(255) NOT NULL,
	`enabled` int NOT NULL DEFAULT 1,
	`prayers` text NOT NULL,
	`offsetMinutes` int NOT NULL DEFAULT 0,
	`soundEnabled` int NOT NULL DEFAULT 1,
	`locale` varchar(8) NOT NULL DEFAULT 'ar',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `prayer_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `prayer_subscriptions_endpointHash_unique` UNIQUE(`endpointHash`)
);
