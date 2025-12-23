import { type Generation, type InsertGeneration } from "@shared/schema";
import { generations } from "@shared/schema";
import { db } from "./db";

export interface IStorage {
  logGeneration(gen: InsertGeneration): Promise<Generation>;
}

export class DatabaseStorage implements IStorage {
  async logGeneration(insertGen: InsertGeneration): Promise<Generation> {
    const [gen] = await db.insert(generations).values(insertGen).returning();
    return gen;
  }
}

export const storage = new DatabaseStorage();
