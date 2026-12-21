CREATE TABLE `salon_settings` (
  `entryId` int NOT NULL,
  `enabled` int NOT NULL DEFAULT 0,
  `paused` int NOT NULL DEFAULT 0,
  `appointments` int NOT NULL DEFAULT 1,
  `accent` varchar(7) NOT NULL DEFAULT '#004e89',
  `theme` enum('light','dark') NOT NULL DEFAULT 'light',
  `welcome` varchar(200),
  `logoMediaId` int,
  `defaultDurationMin` int NOT NULL DEFAULT 25,
  `reviewUrl` varchar(500),
  `dailyReport` int NOT NULL DEFAULT 0,
  `lastReportDate` varchar(10),
  `tvToken` varchar(64) NOT NULL,
  CONSTRAINT `salon_settings_entryId` PRIMARY KEY(`entryId`)
);
--> statement-breakpoint
CREATE TABLE `salon_media` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `mime` varchar(40) NOT NULL,
  `data` mediumtext NOT NULL,
  CONSTRAINT `salon_media_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `salon_barbers` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `name` varchar(80) NOT NULL,
  `photoMediaId` int,
  `active` int NOT NULL DEFAULT 1,
  `deleted` int NOT NULL DEFAULT 0,
  CONSTRAINT `salon_barbers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `salon_barbers_entry` ON `salon_barbers` (`entryId`);
--> statement-breakpoint
CREATE TABLE `salon_tickets` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `day` varchar(10) NOT NULL,
  `number` int NOT NULL,
  `token` varchar(64) NOT NULL,
  `barberId` int NOT NULL,
  `anyBarber` int NOT NULL DEFAULT 0,
  `serviceId` int,
  `serviceName` varchar(160),
  `durationMin` int NOT NULL,
  `name` varchar(80) NOT NULL,
  `phone` varchar(20),
  `child` int NOT NULL DEFAULT 0,
  `userId` int,
  `status` enum('waiting','called','serving','done','no_show','cancelled') NOT NULL DEFAULT 'waiting',
  `createdAt` bigint NOT NULL,
  `calledAt` bigint,
  `startedAt` bigint,
  `finishedAt` bigint,
  CONSTRAINT `salon_tickets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `salon_tickets_number` ON `salon_tickets` (`entryId`,`day`,`number`);
--> statement-breakpoint
CREATE INDEX `salon_tickets_token` ON `salon_tickets` (`token`);
--> statement-breakpoint
CREATE TABLE `salon_slides` (
  `id` int AUTO_INCREMENT NOT NULL,
  `entryId` int NOT NULL,
  `kind` enum('offer','partner','ticker') NOT NULL DEFAULT 'offer',
  `title` varchar(160) NOT NULL,
  `body` varchar(500),
  `mediaId` int,
  `layout` enum('split','full') NOT NULL DEFAULT 'split',
  `startDate` varchar(10),
  `endDate` varchar(10),
  `seconds` int NOT NULL DEFAULT 10,
  `active` int NOT NULL DEFAULT 1,
  `position` int NOT NULL DEFAULT 0,
  CONSTRAINT `salon_slides_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `salon_slides_entry` ON `salon_slides` (`entryId`);
