CREATE TABLE `delivery_stores` (
  `id` int AUTO_INCREMENT NOT NULL,
  `slug` varchar(160) NOT NULL,
  `businessId` int,
  `ownerId` int,
  `name` varchar(160) NOT NULL,
  `kind` enum('restaurant','patisserie') NOT NULL DEFAULT 'restaurant',
  `tagline` varchar(200),
  `cover` varchar(500),
  `phone` varchar(80),
  `address` varchar(500),
  `latitude` decimal(10,7),
  `longitude` decimal(10,7),
  `prepMin` int NOT NULL DEFAULT 20,
  `prepMax` int NOT NULL DEFAULT 35,
  `hours` text NOT NULL,
  `options` text NOT NULL,
  `accepting` int NOT NULL DEFAULT 1,
  `status` enum('pending','approved','suspended') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `delivery_stores_id` PRIMARY KEY(`id`),
  CONSTRAINT `delivery_stores_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `delivery_items` (
  `id` int AUTO_INCREMENT NOT NULL,
  `storeId` int NOT NULL,
  `section` varchar(80) NOT NULL,
  `name` varchar(160) NOT NULL,
  `ingredients` text NOT NULL,
  `price` decimal(10,3) NOT NULL,
  `image` varchar(500),
  `imageCredit` varchar(400),
  `popular` int NOT NULL DEFAULT 0,
  `available` int NOT NULL DEFAULT 1,
  `position` int NOT NULL DEFAULT 0,
  CONSTRAINT `delivery_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `delivery_couriers` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `name` varchar(160) NOT NULL,
  `phone` varchar(80) NOT NULL,
  `vehicle` enum('scooter','bike','car') NOT NULL DEFAULT 'scooter',
  `plate` varchar(40),
  `status` enum('pending','approved','suspended') NOT NULL DEFAULT 'pending',
  `online` int NOT NULL DEFAULT 0,
  `latitude` decimal(10,7),
  `longitude` decimal(10,7),
  `locationUpdatedAt` timestamp NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `delivery_couriers_id` PRIMARY KEY(`id`),
  CONSTRAINT `delivery_couriers_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `delivery_addresses` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `kind` enum('home','apartment','work','other') NOT NULL DEFAULT 'home',
  `address` varchar(300) NOT NULL,
  `details` varchar(500),
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `delivery_addresses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `delivery_orders` (
  `id` int AUTO_INCREMENT NOT NULL,
  `reference` varchar(40) NOT NULL,
  `userId` int NOT NULL,
  `courierId` int,
  `customerName` varchar(160) NOT NULL,
  `phone` varchar(80) NOT NULL,
  `address` varchar(300) NOT NULL,
  `addressDetails` varchar(500),
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `status` enum('placed','assigned','delivering','delivered','cancelled') NOT NULL DEFAULT 'placed',
  `subtotal` decimal(12,3) NOT NULL,
  `deliveryFee` decimal(12,3) NOT NULL,
  `total` decimal(12,3) NOT NULL,
  `cancelReason` varchar(300),
  `rating` int,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `assignedAt` timestamp NULL,
  `deliveredAt` timestamp NULL,
  CONSTRAINT `delivery_orders_id` PRIMARY KEY(`id`),
  CONSTRAINT `delivery_orders_reference_unique` UNIQUE(`reference`)
);
--> statement-breakpoint
CREATE TABLE `delivery_parts` (
  `id` int AUTO_INCREMENT NOT NULL,
  `orderId` int NOT NULL,
  `storeId` int NOT NULL,
  `status` enum('new','accepted','ready','collected','rejected') NOT NULL DEFAULT 'new',
  `subtotal` decimal(12,3) NOT NULL,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `delivery_parts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `delivery_lines` (
  `id` int AUTO_INCREMENT NOT NULL,
  `partId` int NOT NULL,
  `itemId` int NOT NULL,
  `name` varchar(160) NOT NULL,
  `image` varchar(500),
  `quantity` int NOT NULL,
  `unitPrice` decimal(10,3) NOT NULL,
  `extras` text NOT NULL,
  `removed` text NOT NULL,
  `note` varchar(300),
  CONSTRAINT `delivery_lines_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `delivery_items_store` ON `delivery_items` (`storeId`);
--> statement-breakpoint
CREATE INDEX `delivery_addresses_user` ON `delivery_addresses` (`userId`);
--> statement-breakpoint
CREATE INDEX `delivery_orders_user` ON `delivery_orders` (`userId`);
--> statement-breakpoint
CREATE INDEX `delivery_orders_status` ON `delivery_orders` (`status`);
--> statement-breakpoint
CREATE INDEX `delivery_orders_courier` ON `delivery_orders` (`courierId`);
--> statement-breakpoint
CREATE UNIQUE INDEX `delivery_parts_order_store` ON `delivery_parts` (`orderId`,`storeId`);
--> statement-breakpoint
CREATE INDEX `delivery_parts_store` ON `delivery_parts` (`storeId`,`status`);
--> statement-breakpoint
CREATE INDEX `delivery_lines_part` ON `delivery_lines` (`partId`);
