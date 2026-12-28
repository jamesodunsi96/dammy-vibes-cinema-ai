
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildCinemaBrainPrompt,
  validateCinemaStory,
  createCinemaProductionPlan,
} from "./src/ai/cinemaBrain.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;
const DIST_DIR = path.join(__dirname, "dist");

const MIME_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function sendJSON(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });

  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = "";
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;

    if (size > 1024 * 1024) {
      throw new Error("Request is too large.");
    }

    body += chunk;
  }

  return JSON.parse(body || "{}");
}

async function handleAPI(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/cinema/health") {
    return sendJSON(res, 200, {
      ok: true,
      service: "DAMMY VIBES CINEMA AI",
      engine: "DV_CINEMA_ENGINE",
      status: "online",
      aiModelConnected: false,
    });
  }

  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/screenplay"
  ) {
    try {
      const input = await readBody(req);
      const validation = validateCinemaStory(input);

      if (!validation.valid) {
        return sendJSON(res, 400, {
          ok: false,
          errors: validation.errors,
        });
      }

      const prompt = buildCinemaBrainPrompt(input);

      return sendJSON(res, 200, {
        ok: true,
        engine: "DV_CINEMA_ENGINE",
        status: "prompt_prepared",
        aiModelConnected: false,
        prompt,
        message:
          "Your screenplay instructions are ready. Connect an AI model to generate the actual screenplay.",
      });
    } catch (error) {
      return sendJSON(res, 400, {
        ok: false,
        error: error.message,
      });
    }
  }

  if (
    req.method === "POST" &&
    url.pathname === "/api/cinema/production-plan"
  ) {
    try {
      const input = await readBody(req);
      const plan = createCinemaProductionPlan(input.screenplay);

      return sendJSON(res, 200, {
        ok: true,
        productionPlan: plan,
      });
    } catch (error) {
      return sendJSON(res, 400, {
        ok: false,
        error: error.message,
      });
    }
  }

  return sendJSON(res, 404, {
    ok: false,
    error: "API endpoint not found.",
  });
}

function serveWebsite(req, res, url) {
  if (!fs.existsSync(DIST_DIR)) {
    return sendJSON(res, 503, {
      ok: false,
      error: "Website build not found. Run npm run build first.",
    });
  }

  let requestedPath = decodeURIComponent(url.pathname);

  if (requestedPath === "/") {
    requestedPath = "/index.html";
  }

  const filePath = path.resolve(
    DIST_DIR,
    "." + requestedPath
  );

  if (
    filePath !== DIST_DIR &&
    !filePath.startsWith(DIST_DIR + path.sep)
  ) {
    return sendJSON(res, 403, {
      ok: false,
      error: "Access denied.",
    });
  }

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    const indexPath = path.join(DIST_DIR, "index.html");

    if (!fs.existsSync(indexPath)) {
      return sendJSON(res, 404, {
        ok: false,
        error: "Page not found.",
      });
    }

    return fs.createReadStream(indexPath).pipe(res);
  }

  const extension = path.extname(filePath);

  res.writeHead(200, {
    "Content-Type":
      MIME_TYPES[extension] || "application/octet-stream",
  });

  fs.createReadStream(filePath).pipe(res);
}


const WEBSITE_ORIGIN =
  "https://dammy-vibes-cinema-ai.onrender.com";

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;

  if (origin === WEBSITE_ORIGIN) {
    res.setHeader("Access-Control-Allow-Origin", WEBSITE_ORIGIN);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }

  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  try {

    const url = new URL(
      req.url,
      `http://${req.headers.host || "localhost"}`
    );

    if (url.pathname.startsWith("/api/cinema/")) {
      return await handleAPI(req, res, url);
    }

    if (req.method === "GET" || req.method === "HEAD") {
      return serveWebsite(req, res, url);
    }

    return sendJSON(res, 405, {
      ok: false,
      error: "Method not allowed.",
    });
  } catch (error) {
    console.error("Cinema server error:", error);

    return sendJSON(res, 500, {
      ok: false,
      error: "Internal server error.",
    });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(
    `DAMMY VIBES CINEMA AI running on port ${PORT}`
  );
});
