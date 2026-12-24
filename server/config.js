export const config = {
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT) || 8787,
  databasePath: process.env.DATABASE_PATH || "server/data/app.db",
  secureCookies: process.env.SECURE_COOKIES === "true",
};
