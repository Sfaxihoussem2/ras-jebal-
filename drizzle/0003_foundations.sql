ALTER TABLE `users` MODIFY COLUMN `role` enum('user','pro','admin') NOT NULL DEFAULT 'user';
--> statement-breakpoint
CREATE TABLE `listings` (
  `id` int AUTO_INCREMENT NOT NULL,
  `ownerId` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text,
  `category` varchar(120) NOT NULL,
  `address` text,
  `price` varchar(100),
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `listings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
  `id` int AUTO_INCREMENT NOT NULL,
  `listingId` int NOT NULL,
  `reporterEmail` varchar(320),
  `reason` text NOT NULL,
  `status` enum('open','resolved') NOT NULL DEFAULT 'open',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `booking_requests` (
  `id` int AUTO_INCREMENT NOT NULL,
  `listingId` int NOT NULL,
  `requesterName` varchar(160) NOT NULL,
  `requesterPhone` varchar(80) NOT NULL,
  `message` text,
  `status` enum('pending','contacted','closed') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `booking_requests_id` PRIMARY KEY(`id`)
);
