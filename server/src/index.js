import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import listingRoutes from "./routes/listing.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// In production the API also serves the built React app, so one container
// (and one public URL) runs the whole product. Locally, Vite serves the client.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_DIR = process.env.STATIC_DIR || path.resolve(__dirname, "../../client/dist");
const INDEX_HTML = path.join(STATIC_DIR, "index.html");

app.use(express.json());
app.use("/api", healthRoutes);
app.use("/api", authRoutes);
app.use("/api", listingRoutes);

// Unknown API paths get a JSON 404 instead of the web page.
app.use("/api", (req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Not found." } });
});

if (fs.existsSync(INDEX_HTML)) {
    app.use(express.static(STATIC_DIR));
    // Any other GET returns the app, so client-side pages load on refresh.
    app.use((req, res, next) => {
        if (req.method !== "GET") return next();
        res.sendFile(INDEX_HTML);
    });
}

// Client mistakes (status below 500, e.g. malformed JSON) keep their message.
// Anything else is logged here and answered with a generic error, so internal
// details never reach the browser.
app.use((err, req, res, next) => {
    if (err.status && err.status < 500) {
        return res.status(err.status).json({
            error: { code: err.code || "BAD_REQUEST", message: err.message },
        });
    }

    console.error(err);
    res.status(500).json({
        error: { code: "INTERNAL_ERROR", message: "Something went wrong." },
    });
});

app.listen(PORT, () => {
    console.log(`Lunchbox API listening on port ${PORT}`);
});
