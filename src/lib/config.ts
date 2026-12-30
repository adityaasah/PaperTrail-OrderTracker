/**
 * The date the app treats as today. This is the only place to change it.
 * Set it to null to use the real date.
 */
export const FIXED_TODAY: string | null = "2027-01-11";

export const DATABASE_URL = process.env.DATABASE_URL ?? "file:./dev.db";
