const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAPI", {
  isDesktop: true,
  platform: process.platform,
  version: "1.0.0",

  // Konfigurasi Server
  getServerUrl: () => ipcRenderer.invoke("get-server-url"),
  setServerUrl: (url) => ipcRenderer.invoke("set-server-url", url),
  testConnection: (url) => ipcRenderer.invoke("test-connection", url),
  openServerSettings: () => ipcRenderer.invoke("open-server-settings"),

  // Pencetakan Struk POS (Direct / Silent Printing untuk Printer Thermal)
  printReceipt: (options) => ipcRenderer.invoke("print-receipt", options),
  getPrinters: () => ipcRenderer.invoke("get-printers"),

  // Kontrol Jendela POS
  toggleKiosk: () => ipcRenderer.invoke("toggle-kiosk"),
  minimize: () => ipcRenderer.invoke("window-minimize"),
  maximize: () => ipcRenderer.invoke("window-maximize"),
  close: () => ipcRenderer.invoke("window-close"),
});
