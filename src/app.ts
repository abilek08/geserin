import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import path from "node:path";
import apiRouter from "./routes/apiRoute.ts";
import { errorHandler } from "./middlewares/errorHandler.ts";
import { logger } from "./utils/logger.ts";

const app = express();

const isDevelopment = process.env.NODE_ENV === "development";

app.use(express.json());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        origin.includes("localhost") ||
        origin.includes("127.0.0.1") ||
        origin.includes("192.168.") ||
        origin.endsWith(".abilex.my.id") ||
        origin === "https://abilex.my.id"
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

// Izinkan Content-Security-Policy agar Tailwind CDN dan skrip inline berjalan lancar
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

if (!isDevelopment) {
  app.use(
    rateLimit({
      windowMs: 1000 * 60 * 1,
      limit: 300,
    })
  );
}

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.access(
      `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`
    );
  });
  next();
});

// Sajikan aset statis frontend
const publicDir = path.resolve(process.cwd(), "public");
app.use(express.static(publicDir, { index: false }));

// Sajikan proyek presentasi alpro standalone
const presentasiDir = path.resolve(process.cwd(), "presentasi-alpro");
app.use("/presentasi", express.static(presentasiDir));

// API Routes
app.use("/api/v1", apiRouter);

/**
 * Memeriksa apakah request berasal dari jaringan lokal (Localhost atau Wi-Fi lokal toko)
 * Jika request datang melalui Cloudflare Tunnel (header cf-ray / cf-connecting-ip terdeteksi),
 * maka request tersebut dianggap berasal dari publik / internet luar.
 */
function isLocalNetwork(req: Request): boolean {
  if (req.headers["cf-ray"] || req.headers["cf-connecting-ip"] || req.headers["cf-visitor"]) {
    return false;
  }

  const rawIp = req.socket.remoteAddress || "";
  if (rawIp === "127.0.0.1" || rawIp === "::1" || rawIp.endsWith("127.0.0.1")) {
    return true;
  }

  const ip = rawIp.replace(/^.*:/, "");
  if (
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    ip.startsWith("100.") ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip)
  ) {
    return true;
  }

  return false;
}

// Routing Halaman Frontend (Domain & Path Dispatcher)
app.all(
  ["/", "/pesan", "/order", "/kasir", "/admin"],
  (req: Request, res: Response) => {
    // 1. Akses Portal Kasir / Admin
    if (req.path === "/kasir" || req.path === "/admin") {
      if (!isLocalNetwork(req)) {
        res.status(403).send(`
          <!DOCTYPE html>
          <html lang="id">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Akses Terbatas — Portal Kasir GESERIN</title>
            <script src="https://cdn.tailwindcss.com"></script>
          </head>
          <body class="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div class="max-w-md w-full bg-white border-2 border-black rounded-2xl p-8 shadow-xl text-center space-y-4">
              <div class="text-5xl">🔒</div>
              <h1 class="font-serif text-2xl font-black text-gray-900">Akses Kasir Terbatas</h1>
              <p class="text-sm text-gray-600 leading-relaxed">
                Untuk menjaga integritas data dan keamanan transaksi, Portal Mesin Kasir hanya dapat diakses melalui <strong>perangkat kasir (Localhost)</strong> atau <strong>jaringan Wi-Fi toko yang sama</strong>.
              </p>
              <div class="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 text-left font-mono space-y-1">
                <div class="font-bold">Akses Kasir Lokal Toko:</div>
                <div>• http://localhost:1234/kasir</div>
                <div>• http://192.168.1.101:1234/kasir</div>
              </div>
              <div class="pt-2">
                <a href="/" class="inline-block px-5 py-2.5 bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 shadow">
                  Kembali ke Halaman Pesan Makanan ➔
                </a>
              </div>
            </div>
          </body>
          </html>
        `);
        return;
      }
      res.sendFile(path.join(publicDir, "index.html"));
      return;
    }

    // 2. Path / (root), /pesan, atau /order -> Halaman Pesan Makanan Pembeli
    res.sendFile(path.join(publicDir, "pesan.html"));
  }
);

// 404 Handler untuk endpoint API yang tidak ditemukan
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Endpoint tidak ditemukan",
    },
  });
});

app.use(errorHandler);

export default app;