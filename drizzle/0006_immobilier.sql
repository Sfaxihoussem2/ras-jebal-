ALTER TABLE `listings`
  ADD COLUMN `transactionType` enum('sale','rent') NOT NULL DEFAULT 'sale',
  ADD COLUMN `propertyType` varchar(80),
  ADD COLUMN `currency` varchar(8) NOT NULL DEFAULT 'TND',
  ADD COLUMN `city` varchar(120),
  ADD COLUMN `neighborhood` varchar(160),
  ADD COLUMN `surfaceArea` decimal(12,2),
  ADD COLUMN `landArea` decimal(12,2),
  ADD COLUMN `bedrooms` int,
  ADD COLUMN `bathrooms` int,
  ADD COLUMN `sellerType` enum('individual','agency') NOT NULL DEFAULT 'individual',
  ADD COLUMN `contactName` varchar(160),
  ADD COLUMN `contactPhone` varchar(80),
  ADD COLUMN `contactWhatsapp` varchar(80),
  ADD COLUMN `imageUrls` text,
  ADD COLUMN `mainImageUrl` text,
  ADD COLUMN `latitude` decimal(10,7),
  ADD COLUMN `longitude` decimal(10,7),
  ADD COLUMN `featured` int NOT NULL DEFAULT 0,
  ADD COLUMN `publishedAt` timestamp NULL;
--> statement-breakpoint
ALTER TABLE `listings` MODIFY COLUMN `status` enum('pending','approved','rejected','sold','rented','expired','unavailable') NOT NULL DEFAULT 'pending';
