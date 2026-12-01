import { Router } from "express";

const router = Router();

// The commit is how the CD pipeline (and the TA) can confirm which version is live.
// Render sets RENDER_GIT_COMMIT; other hosts can set GIT_COMMIT.
const COMMIT = process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || "unknown";

router.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", service: "lunchbox-api", commit: COMMIT });
});

export default router;
