CREATE TABLE `businesses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`slug` varchar(220) NOT NULL,
	`name` varchar(255) NOT NULL,
	`category` varchar(255) NOT NULL,
	`subcategory` text,
	`description` text,
	`address` text,
	`gps` varchar(255),
	`phone` varchar(255),
	`whatsapp` varchar(255),
	`facebook` text,
	`instagram` text,
	`tiktok` text,
	`website` text,
	`hours` text,
	`services` text,
	`products` text,
	`prices` text,
	`cataloguesPromotions` text,
	`deliveryPayment` text,
	`source` text,
	`verification` varchar(80),
	`verifiedAt` varchar(32),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `businesses_id` PRIMARY KEY(`id`),
	CONSTRAINT `businesses_externalId_unique` UNIQUE(`externalId`),
	CONSTRAINT `businesses_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `catalogues` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`businessName` varchar(255) NOT NULL,
	`category` varchar(255) NOT NULL,
	`type` varchar(160),
	`description` text,
	`source` text,
	`checkedAt` varchar(32),
	`status` varchar(80),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `catalogues_id` PRIMARY KEY(`id`),
	CONSTRAINT `catalogues_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(160) NOT NULL,
	`name` varchar(255) NOT NULL,
	`count` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `categories_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`slug` varchar(240) NOT NULL,
	`name` varchar(255) NOT NULL,
	`storeName` varchar(255) NOT NULL,
	`category` varchar(255),
	`brand` varchar(255),
	`reference` varchar(255),
	`description` text,
	`format` text,
	`price` varchar(100),
	`oldPrice` varchar(100),
	`promotion` text,
	`image` text,
	`availability` text,
	`checkedAt` varchar(32),
	`source` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_externalId_unique` UNIQUE(`externalId`),
	CONSTRAINT `products_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `services` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`businessName` varchar(255) NOT NULL,
	`category` varchar(255) NOT NULL,
	`name` varchar(255) NOT NULL,
	`price` varchar(100),
	`duration` varchar(100),
	`bookingOrQueue` text,
	`checkedAt` varchar(32),
	`source` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `services_id` PRIMARY KEY(`id`),
	CONSTRAINT `services_externalId_unique` UNIQUE(`externalId`)
);
