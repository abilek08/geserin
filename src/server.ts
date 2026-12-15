import "dotenv/config";
import app from "./app.ts";
import { runMigrations } from "./database/migrate.ts";
import { logger } from "./utils/logger.ts";

const PORT = Number(process.env.PORT) || 8080;

try {
  runMigrations();

  app.listen(PORT, () => {
    logger.info(`Server berjalan di http://localhost:${PORT}`);
  });

} catch (error) {
  logger.error(`Gagal memulai server: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
