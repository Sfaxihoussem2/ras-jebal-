CREATE TABLE `offers` (
  `id` int AUTO_INCREMENT NOT NULL,
  `slug` varchar(240) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `image` text,
  `category` varchar(160) NOT NULL,
  `merchantName` varchar(255) NOT NULL,
  `originalPrice` varchar(100),
  `discountedPrice` varchar(100),
  `discountPercentage` int,
  `startsAt` timestamp NOT NULL,
  `expiresAt` timestamp NOT NULL,
  `status` enum('draft','pending','approved','expired','unavailable') NOT NULL DEFAULT 'pending',
  `detailsUrl` varchar(500),
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `offers_id` PRIMARY KEY(`id`),
  CONSTRAINT `offers_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `merchant_registrations` (
  `id` int AUTO_INCREMENT NOT NULL,
  `businessName` varchar(255) NOT NULL,
  `category` varchar(160) NOT NULL,
  `contactName` varchar(160) NOT NULL,
  `phone` varchar(80) NOT NULL,
  `email` varchar(320),
  `address` text NOT NULL,
  `description` text,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `merchant_registrations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `newsletter_subscriptions` (
  `id` int AUTO_INCREMENT NOT NULL,
  `email` varchar(320) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `newsletter_subscriptions_id` PRIMARY KEY(`id`),
  CONSTRAINT `newsletter_subscriptions_email_unique` UNIQUE(`email`)
);
