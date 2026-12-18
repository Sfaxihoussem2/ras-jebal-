CREATE TABLE `projects` (
  `id` int AUTO_INCREMENT NOT NULL,
  `ownerId` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `slug` varchar(280) NOT NULL,
  `shortDescription` varchar(500) NOT NULL,
  `description` text NOT NULL,
  `category` varchar(120) NOT NULL,
  `location` varchar(180) NOT NULL,
  `images` text,
  `objectives` text,
  `requirements` text,
  `contactName` varchar(160),
  `contactPhone` varchar(80),
  `contactEmail` varchar(320),
  `status` enum('planned','active','completed','archived') NOT NULL DEFAULT 'planned',
  `moderationStatus` enum('pending','approved','rejected','removed') NOT NULL DEFAULT 'pending',
  `rejectionReason` text,
  `moderatorId` int,
  `reviewedAt` timestamp NULL,
  `publishedAt` timestamp NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `projects_id` PRIMARY KEY(`id`),
  CONSTRAINT `projects_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `project_favorites` (
  `id` int AUTO_INCREMENT NOT NULL,
  `projectId` int NOT NULL,
  `userId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `project_favorites_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_reports` (
  `id` int AUTO_INCREMENT NOT NULL,
  `projectId` int NOT NULL,
  `reporterId` int,
  `reporterEmail` varchar(320),
  `reason` text NOT NULL,
  `status` enum('open','resolved') NOT NULL DEFAULT 'open',
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `project_reports_id` PRIMARY KEY(`id`)
);
