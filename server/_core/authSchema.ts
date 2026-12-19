import { int, mysqlTable, timestamp, varchar } from "drizzle-orm/mysql-core";

/** Credentials are kept separately so legacy user rows remain untouched. */
export const emailCredentials = mysqlTable("email_credentials", {
  userId: int("userId").primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
