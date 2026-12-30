CREATE TABLE `business_service_config` (
	`businessId` int NOT NULL,
	`reservation` int NOT NULL DEFAULT 0,
	`delivery` int NOT NULL DEFAULT 0,
	`dineIn` int NOT NULL DEFAULT 0,
	`takeaway` int NOT NULL DEFAULT 0,
	`slots` varchar(500) NOT NULL DEFAULT '12:00,13:00,19:00,19:30,20:00,20:30,21:00',
	`pickupSlots` varchar(500) NOT NULL DEFAULT 'ASAP,12:30,13:00,13:30,19:30,20:00,20:30',
	CONSTRAINT `business_service_config_businessId` PRIMARY KEY(`businessId`)
);
--> statement-breakpoint
CREATE TABLE `business_tables` (
	`id` int AUTO_INCREMENT NOT NULL,
	`businessId` int NOT NULL,
	`label` varchar(40) NOT NULL,
	`zone` varchar(60) NOT NULL,
	`seats` int NOT NULL,
	`active` int NOT NULL DEFAULT 1,
	CONSTRAINT `business_tables_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `table_bookings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reference` varchar(16) NOT NULL,
	`businessId` int NOT NULL,
	`tableId` int NOT NULL,
	`userId` int,
	`date` varchar(10) NOT NULL,
	`time` varchar(5) NOT NULL,
	`people` int NOT NULL,
	`name` varchar(80) NOT NULL,
	`phone` varchar(30) NOT NULL,
	`status` enum('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `table_bookings_id` PRIMARY KEY(`id`),
	CONSTRAINT `table_bookings_reference_unique` UNIQUE(`reference`)
);
--> statement-breakpoint
CREATE INDEX `business_tables_business` ON `business_tables` (`businessId`);
--> statement-breakpoint
CREATE INDEX `table_bookings_slot` ON `table_bookings` (`businessId`,`date`);
