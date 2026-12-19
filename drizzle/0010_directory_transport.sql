CREATE TABLE `directory_entries` (
  `id` int AUTO_INCREMENT NOT NULL,
  `vertical` varchar(60) NOT NULL,
  `slug` varchar(240) NOT NULL,
  `title` varchar(255) NOT NULL,
  `summary` varchar(500),
  `description` text,
  `address` text,
  `city` varchar(120),
  `priceLabel` varchar(160),
  `contactName` varchar(160),
  `contactPhone` varchar(80),
  `contactWhatsapp` varchar(80),
  `imageUrls` text,
  `attributes` text,
  `latitude` decimal(10,7),
  `longitude` decimal(10,7),
  `ownerId` int,
  `featured` int NOT NULL DEFAULT 0,
  `premiumUntil` timestamp NULL,
  `status` enum('pending','approved','rejected','expired','unavailable') NOT NULL DEFAULT 'pending',
  `rejectionReason` text,
  `expiresAt` timestamp NULL,
  `publishedAt` timestamp NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `directory_entries_id` PRIMARY KEY(`id`),
  CONSTRAINT `directory_entries_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `directory_reports` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `reporterEmail` varchar(320),
  `reason` text NOT NULL,
  `status` enum('open','resolved') NOT NULL DEFAULT 'open',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `directory_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `service_requests` (
  `id` int AUTO_INCREMENT NOT NULL,
  `reference` varchar(40) NOT NULL,
  `kind` varchar(40) NOT NULL,
  `entryId` int,
  `businessId` int,
  `userId` int,
  `name` varchar(160) NOT NULL,
  `phone` varchar(80) NOT NULL,
  `email` varchar(320),
  `preferredDate` varchar(40),
  `message` text,
  `payload` text,
  `status` enum('pending','contacted','confirmed','closed') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `service_requests_id` PRIMARY KEY(`id`),
  CONSTRAINT `service_requests_reference_unique` UNIQUE(`reference`)
);
--> statement-breakpoint
CREATE TABLE `favorites` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `targetType` varchar(40) NOT NULL,
  `targetRef` varchar(240) NOT NULL,
  `label` varchar(255),
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `favorites_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `alert_subscriptions` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int,
  `contact` varchar(320) NOT NULL,
  `topic` varchar(120) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `alert_subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `transport_drivers` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `kind` enum('taxi','louage') NOT NULL,
  `name` varchar(160) NOT NULL,
  `phone` varchar(80) NOT NULL,
  `plate` varchar(40),
  `line` varchar(160),
  `available` int NOT NULL DEFAULT 0,
  `latitude` decimal(10,7),
  `longitude` decimal(10,7),
  `locationUpdatedAt` timestamp NULL,
  `status` enum('pending','approved','suspended') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `transport_drivers_id` PRIMARY KEY(`id`),
  CONSTRAINT `transport_drivers_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `taxi_rides` (
  `id` int AUTO_INCREMENT NOT NULL,
  `reference` varchar(40) NOT NULL,
  `passengerName` varchar(160) NOT NULL,
  `passengerPhone` varchar(80) NOT NULL,
  `pickupLabel` varchar(255),
  `pickupLat` decimal(10,7) NOT NULL,
  `pickupLng` decimal(10,7) NOT NULL,
  `destination` varchar(255),
  `estimatedPrice` varchar(80),
  `driverId` int,
  `status` enum('requested','accepted','arrived','completed','cancelled') NOT NULL DEFAULT 'requested',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `taxi_rides_id` PRIMARY KEY(`id`),
  CONSTRAINT `taxi_rides_reference_unique` UNIQUE(`reference`)
);
--> statement-breakpoint
CREATE TABLE `louage_reports` (
  `id` int AUTO_INCREMENT NOT NULL,
  `driverId` int NOT NULL,
  `line` varchar(160) NOT NULL,
  `event` enum('arrived','departed') NOT NULL,
  `seatsFree` int,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `louage_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `business_owners` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `businessId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `business_owners_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `business_events` (
  `id` int AUTO_INCREMENT NOT NULL,
  `businessId` int NOT NULL,
  `type` enum('view','call','whatsapp') NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `business_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `practical_data` (
  `key` varchar(80) NOT NULL,
  `payload` text NOT NULL,
  `updatedBy` int,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `practical_data_key` PRIMARY KEY(`key`)
);
