import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// We keep a log of generations, though the files are processed on-the-fly
export const generations = pgTable("generations", {
  id: serial("id").primaryKey(),
  folderName: text("folder_name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertGenerationSchema = createInsertSchema(generations).pick({
  folderName: true,
});

export type Generation = typeof generations.$inferSelect;
export type InsertGeneration = z.infer<typeof insertGenerationSchema>;
