CREATE TABLE `password_resets` (
  `userId` int NOT NULL,
  `codeHash` varchar(64) NOT NULL,
  `attempts` int NOT NULL DEFAULT 0,
  `sentAt` timestamp NOT NULL DEFAULT (now()),
  `expiresAt` timestamp NOT NULL DEFAULT (now()),
  `windowStart` timestamp NOT NULL DEFAULT (now()),
  `sentCount` int NOT NULL DEFAULT 1,
  CONSTRAINT `password_resets_userId` PRIMARY KEY(`userId`)
);
