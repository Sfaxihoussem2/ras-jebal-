ALTER TABLE `users` MODIFY COLUMN `role` enum('user','pro','moderator','admin') NOT NULL DEFAULT 'user';
--> statement-breakpoint
CREATE TABLE `reservations` (
  `id` int AUTO_INCREMENT NOT NULL,
  `reservationReference` varchar(40) NOT NULL,
  `businessId` int NOT NULL,
  `customerId` int,
  `customerName` varchar(160) NOT NULL,
  `customerPhone` varchar(80) NOT NULL,
  `reservationDate` varchar(10) NOT NULL,
  `reservationTime` varchar(5) NOT NULL,
  `numberOfPeople` int NOT NULL,
  `customerNotes` text,
  `status` enum('pending','confirmed','rejected','cancelled') NOT NULL DEFAULT 'pending',
  `moderatorId` int,
  `moderatorNotes` text,
  `rejectionReason` text,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `reviewedAt` timestamp NULL,
  CONSTRAINT `reservations_id` PRIMARY KEY(`id`),
  CONSTRAINT `reservations_reference_unique` UNIQUE(`reservationReference`)
);
--> statement-breakpoint
CREATE TABLE `reservation_actions` (
  `id` int AUTO_INCREMENT NOT NULL,
  `reservationId` int NOT NULL,
  `moderatorId` int NOT NULL,
  `action` enum('approved','rejected','cancelled') NOT NULL,
  `reason` text,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `reservation_actions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `reservationId` int,
  `readAt` timestamp NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
