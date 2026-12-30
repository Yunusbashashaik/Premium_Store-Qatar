import { sendStorefront } from "./storefront.js";
import { listPublicServices } from "./models/Service.js";
import { getAllSettings, getSetting, setSetting } from "./models/Settings.js";
import { registerDesignAssetStorageRoutes } from "./mysql/designAssets.js";
import { requireAdmin } from "./middleware/auth.js";
import cors from "cors";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { getUploadsDir, initDatabase } from "./db/connection.js";
import { startAdminCatalogSyncLoop } from "./db/adminCatalog.js";
import { seedDatabase } from "./db/seed.js";
import { getHealthPayload } from "./health.js";
import { adminRouter } from "./routes/admin.js";
import { complaintRouter } from "./routes/complaints.js";
import { servicesRouter } from "./routes/services.js";
import { settingsRouter } from "./routes/settings.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || "0.0.0.0";

initDatabase();
export const catalogReady = seedDatabase();

const app = express();
app.set("trust proxy", 1);
app.use(cors({ origin: true }));
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => {
  res.json(getHealthPayload());
});

app.use("/api/uploads", express.static(getUploadsDir()));
app.use("/api/services", servicesRouter);
app.use("/api/settings", settingsRouter);
registerDesignAssetStorageRoutes(app,{read:getSetting,write:(key,value)=>{if(!getSetting(key))setSetting(key,value);}},requireAdmin);
app.use("/api/admin", adminRouter);
app.use("/api/complaints", complaintRouter);

const clientDist = path.join(__dirname, "..", "..", "client", "dist");
const sendPage = (req,res,next) => sendStorefront(req,res,clientDist,listPublicServices,getAllSettings).catch(next);
app.get(["/","/index.html"],sendPage);
app.use(express.static(clientDist,{index:false}));
app.get("*",(req,res,next)=>req.path.startsWith("/api") ? next() : sendPage(req,res,next));

export function startServer() {
  if (process.env.NODE_ENV === "test") return;
  if (app.listening || startServer.started) return;
  startServer.started = true;

  const passengerGlobal = typeof globalThis.PhusionPassenger !== "undefined";
  const passengerEnv = Boolean(
    process.env.PASSENGER_APP_ENV || process.env.PASSENGER_SPAWN_WORK_DIR,
  );

  if (passengerGlobal) {
    globalThis.PhusionPassenger.configure({ autoInstall: false });
  catalogReady.catch((err) => {
    console.error("Catalog boot failed", err);
  }).then(() => {
    startAdminCatalogSyncLoop();
    app.listen("passenger");
    console.log("Premium Store API listening via Phusion Passenger");
  });
    return;
  }

  catalogReady.catch((err) => {
    console.error("Catalog boot failed", err);
  }).then(() => {
    startAdminCatalogSyncLoop();
    app.listen(PORT, HOST, () => {
      console.log(
        `Premium Store API listening on http://${HOST}:${PORT}${passengerEnv ? " (Passenger env)" : ""}`,
      );
    });
  });
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  startServer();
}

export { app };
export default app;
