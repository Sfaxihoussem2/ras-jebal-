ALTER TABLE `products` ADD COLUMN `stock` int NULL;
--> statement-breakpoint
CREATE TABLE `carts` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `carts_id` PRIMARY KEY(`id`),
  CONSTRAINT `carts_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `cart_items` (
  `id` int AUTO_INCREMENT NOT NULL,
  `cartId` int NOT NULL,
  `productId` int NOT NULL,
  `quantity` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `cart_items_id` PRIMARY KEY(`id`),
  CONSTRAINT `cart_items_cart_product_unique` UNIQUE(`cartId`, `productId`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
  `id` int AUTO_INCREMENT NOT NULL,
  `userId` int NOT NULL,
  `reference` varchar(40) NOT NULL,
  `customerName` varchar(160) NOT NULL,
  `phone` varchar(80) NOT NULL,
  `deliveryAddress` text NOT NULL,
  `deliveryInstructions` text,
  `paymentMethod` enum('cash_on_delivery') NOT NULL,
  `paymentStatus` enum('pending','paid','failed') NOT NULL DEFAULT 'pending',
  `status` enum('pending','confirmed','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  `subtotal` decimal(12,3) NOT NULL,
  `deliveryFee` decimal(12,3) NOT NULL DEFAULT '0',
  `total` decimal(12,3) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `orders_id` PRIMARY KEY(`id`),
  CONSTRAINT `orders_reference_unique` UNIQUE(`reference`)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
  `id` int AUTO_INCREMENT NOT NULL,
  `orderId` int NOT NULL,
  `productId` int NOT NULL,
  `productName` varchar(255) NOT NULL,
  `productSlug` varchar(240) NOT NULL,
  `productImage` text,
  `unitPrice` decimal(12,3) NOT NULL,
  `quantity` int NOT NULL,
  `lineTotal` decimal(12,3) NOT NULL,
  CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);
