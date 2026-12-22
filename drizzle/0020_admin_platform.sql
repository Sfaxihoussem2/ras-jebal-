ALTER TABLE `businesses` ADD `hiddenAt` timestamp NULL;
--> statement-breakpoint
ALTER TABLE `products` ADD `hiddenAt` timestamp NULL;
--> statement-breakpoint
ALTER TABLE `categories` ADD `labelFr` varchar(160);
--> statement-breakpoint
ALTER TABLE `categories` ADD `labelAr` varchar(160);
--> statement-breakpoint
ALTER TABLE `categories` ADD `labelEn` varchar(160);
--> statement-breakpoint
ALTER TABLE `categories` ADD `hiddenAt` timestamp NULL;
--> statement-breakpoint
ALTER TABLE `categories` ADD `position` int NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE `audit_log` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `userName` varchar(160),
  `role` varchar(20) NOT NULL,
  `action` varchar(80) NOT NULL,
  `target` varchar(255),
  `detail` varchar(255),
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `audit_log_id` PRIMARY KEY(`id`)
) CHARACTER SET utf8mb4;
--> statement-breakpoint
CREATE INDEX `audit_log_created` ON `audit_log` (`createdAt`);
