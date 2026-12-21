CREATE TABLE `business_items` (
  `id` int AUTO_INCREMENT NOT NULL,
  `businessId` int NOT NULL,
  `category` varchar(80) NOT NULL,
  `name` varchar(160) NOT NULL,
  `description` text,
  `priceLabel` varchar(80),
  `imageUrl` varchar(500),
  `available` int NOT NULL DEFAULT 1,
  `position` int NOT NULL DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `business_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `business_items_business` ON `business_items` (`businessId`);
--> statement-breakpoint
CREATE TABLE `business_photos` (
  `id` int AUTO_INCREMENT NOT NULL,
  `businessId` int NOT NULL,
  `url` varchar(500) NOT NULL,
  `caption` varchar(160),
  `position` int NOT NULL DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `business_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `business_photos_business` ON `business_photos` (`businessId`);
--> statement-breakpoint
CREATE TABLE `entry_reviews` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `userId` int NOT NULL,
  `authorName` varchar(160) NOT NULL,
  `rating` int NOT NULL,
  `comment` text,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `entry_reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `entry_reviews_entry_user` ON `entry_reviews` (`entryId`,`userId`);
