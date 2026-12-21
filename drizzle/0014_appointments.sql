CREATE TABLE `booking_settings` (
  `entryId` int NOT NULL,
  `slotStepMin` int NOT NULL DEFAULT 15,
  `minNoticeMin` int NOT NULL DEFAULT 60,
  `maxDaysAhead` int NOT NULL DEFAULT 30,
  `capacity` int NOT NULL DEFAULT 1,
  `autoConfirm` int NOT NULL DEFAULT 0,
  CONSTRAINT `booking_settings_entryId` PRIMARY KEY(`entryId`)
);
--> statement-breakpoint
CREATE TABLE `booking_services` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `name` varchar(160) NOT NULL,
  `durationMin` int NOT NULL,
  `priceLabel` varchar(80),
  `active` int NOT NULL DEFAULT 1,
  `position` int NOT NULL DEFAULT 0,
  CONSTRAINT `booking_services_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `booking_hours` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `weekday` int NOT NULL,
  `openMin` int NOT NULL,
  `closeMin` int NOT NULL,
  CONSTRAINT `booking_hours_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `booking_days_off` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `date` varchar(10) NOT NULL,
  `reason` varchar(160),
  CONSTRAINT `booking_days_off_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `appointments` (
  `id` int AUTO_INCREMENT NOT NULL,
  `reference` varchar(40) NOT NULL,
  `entryId` int NOT NULL,
  `serviceId` int NOT NULL,
  `userId` int,
  `customerName` varchar(160) NOT NULL,
  `customerPhone` varchar(80) NOT NULL,
  `date` varchar(10) NOT NULL,
  `startMin` int NOT NULL,
  `endMin` int NOT NULL,
  `status` enum('pending','confirmed','declined','cancelled','completed','no_show') NOT NULL DEFAULT 'pending',
  `note` text,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `appointments_id` PRIMARY KEY(`id`),
  CONSTRAINT `appointments_reference_unique` UNIQUE(`reference`)
);
--> statement-breakpoint
CREATE INDEX `appointments_entry_date` ON `appointments` (`entryId`,`date`);
