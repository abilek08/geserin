import fs from "node:fs";
import path from "node:path";

const LOG_DIR = path.resolve(process.cwd(), "logs");
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

function writeLog(filename: string, message: string): void {
  const timestamp = new Date().toISOString();
  const logLine = `[${timestamp}] ${message}\n`;
  
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    fs.appendFileSync(path.join(LOG_DIR, filename), logLine);
  } catch (err) {
    process.stderr.write(
      `[LOG_ERROR] Gagal menulis ke ${filename}: ${err instanceof Error ? err.message : String(err)}\n`
    );
  }

  if (process.env.NODE_ENV !== "test") {
    process.stdout.write(logLine);
  }
}

export const logger = {
  info: (msg: string) => writeLog("app.log", `[INFO] ${msg}`),
  error: (msg: string) => writeLog("error.log", `[ERROR] ${msg}`),
  warn: (msg: string) => writeLog("app.log", `[WARN] ${msg}`),
  access: (msg: string) => writeLog("access.log", `[ACCESS] ${msg}`),
};