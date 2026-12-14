export default {
  out: "./drizzle",
  schema: "./src/server/db/schema.ts",
  dialect: "sqlite",
  driver: "d1-http",
} as const;