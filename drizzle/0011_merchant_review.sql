ALTER TABLE `merchant_registrations` ADD `userId` int;
--> statement-breakpoint
ALTER TABLE `merchant_registrations` ADD `businessId` int;
--> statement-breakpoint
ALTER TABLE `merchant_registrations` ADD `rejectionReason` text;
--> statement-breakpoint
CREATE UNIQUE INDEX `business_owners_user_business` ON `business_owners` (`userId`,`businessId`);
