const { app, BrowserWindow, ipcMain, globalShortcut, net } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

let mainWindow = null;

// Lokasi penyimpanan konfigurasi lokal
const configPath = path.join(app.getPath("userData"), "settings.json");

function loadSettings() {
  try {
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Gagal membaca settings.json:", err);
  }
  return {
    serverUrl: "https://kasir.abilex.my.id",
    kioskMode: false,
    silentPrint: false,
    printerName: "",
  };
}

function saveSettings(settings) {
  try {
    const dir = path.dirname(configPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(configPath, JSON.stringify(settings, null, 2), "utf-8");
  } catch (err) {
    console.error("Gagal menyimpan settings.json:", err);
  }
}

let currentSettings = loadSettings();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 700,
    title: "GESERIN POS — Mesin Kasir Desktop",
    backgroundColor: "#ffffff",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      spellcheck: false,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    if (currentSettings.kioskMode) {
      mainWindow.setKiosk(true);
    }
  });

  // Muat URL server atau halaman offline jika gagal
  loadServerOrFallback(currentSettings.serverUrl);

  // Tangani kegagalan pemuatan halaman (misal server belum aktif)
  mainWindow.webContents.on("did-fail-load", (event, errorCode, errorDescription, validatedURL) => {
    // Abaikan pembatalan biasa (misal navigasi cepat)
    if (errorCode === -3) return;
    console.warn(`Gagal memuat ${validatedURL} (${errorCode}: ${errorDescription}), beralih ke layar konfigurasi.`);
    loadFallback();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function loadServerOrFallback(url) {
  if (!mainWindow) return;
  const targetUrl = url || "https://kasir.abilex.my.id";
  mainWindow.loadURL(targetUrl).catch((err) => {
    console.warn(`Gagal loadURL: ${err.message}. Memuat layar konfigurasi.`);
    loadFallback();
  });
}

function loadFallback() {
  if (!mainWindow) return;
  mainWindow.loadFile(path.join(__dirname, "offline-fallback", "index.html"));
}

// ==========================================
// IPC Handlers untuk Preload API
// ==========================================

ipcMain.handle("get-server-url", () => {
  return currentSettings.serverUrl;
});

ipcMain.handle("set-server-url", (_event, url) => {
  currentSettings.serverUrl = url;
  saveSettings(currentSettings);
  loadServerOrFallback(url);
  return true;
});

ipcMain.handle("open-server-settings", () => {
  loadFallback();
  return true;
});

ipcMain.handle("test-connection", async (_event, targetUrl) => {
  return new Promise((resolve) => {
    try {
      const request = net.request({
        url: targetUrl,
        method: "HEAD",
      });
      request.on("response", (response) => {
        resolve(response.statusCode >= 200 && response.statusCode < 400);
      });
      request.on("error", () => {
        resolve(false);
      });
      request.setTimeout(5000, () => {
        request.abort();
        resolve(false);
      });
      request.end();
    } catch {
      resolve(false);
    }
  });
});

ipcMain.handle("toggle-kiosk", () => {
  if (!mainWindow) return false;
  const isKiosk = !mainWindow.isKiosk();
  mainWindow.setKiosk(isKiosk);
  currentSettings.kioskMode = isKiosk;
  saveSettings(currentSettings);
  return isKiosk;
});

ipcMain.handle("get-printers", async () => {
  if (!mainWindow) return [];
  return await mainWindow.webContents.getPrintersAsync();
});

ipcMain.handle("print-receipt", async (_event, options = {}) => {
  if (!mainWindow) return false;
  return new Promise((resolve) => {
    mainWindow.webContents.print(
      {
        silent: options.silent ?? currentSettings.silentPrint,
        printBackground: true,
        deviceName: options.printerName || currentSettings.printerName || "",
        margins: { marginType: "none" },
        ...options,
      },
      (success, failureReason) => {
        if (!success) {
          console.warn("Pencetakan struk gagal:", failureReason);
        }
        resolve(success);
      }
    );
  });
});

ipcMain.handle("window-minimize", () => {
  mainWindow?.minimize();
});

ipcMain.handle("window-maximize", () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.handle("window-close", () => {
  mainWindow?.close();
});

// ==========================================
// Lifecycle Aplikasi & Shortcut Keyboard POS
// ==========================================

app.whenReady().then(() => {
  createWindow();

  // Shortcut F11 untuk Kiosk / Fullscreen POS
  globalShortcut.register("F11", () => {
    if (mainWindow) {
      const current = mainWindow.isKiosk();
      mainWindow.setKiosk(!current);
      currentSettings.kioskMode = !current;
      saveSettings(currentSettings);
    }
  });

  // Shortcut F2 untuk membuka layar setting server
  globalShortcut.register("F2", () => {
    loadFallback();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
