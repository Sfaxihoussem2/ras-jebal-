CREATE TABLE `business_names` (
  `businessId` int NOT NULL,
  `fr` varchar(255) NOT NULL,
  `ar` varchar(255) NOT NULL,
  `en` varchar(255) NOT NULL,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `business_names_businessId` PRIMARY KEY(`businessId`)
) CHARACTER SET utf8mb4;
