import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/juman";

// Disable prefetching as it's not supported by database poolers like Supabase's PgBouncer/Supavisor
export const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });
