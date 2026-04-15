#!/usr/bin/env node

import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { exec } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDomain, normalizeDomain } from "./lib/domains.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const PORT = 3000;
const INDEX_MD = path.join(ROOT, "index.md");

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".ico": "image/x-icon",
};

function ext(p) {
    return path.extname(p).toLowerCase();
}

function json(res, status, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
    });
    res.end(body);
}

async function addDomain(domain) {
    const raw = await readFile(INDEX_MD, "utf8");
    const lines = raw.split(/\r?\n/);

    // Check for duplicate (case-insensitive)
    if (lines.some(l => l.trim().toLowerCase() === domain)) {
        return "exists";
    }

    // Append to a group called "Добавленные" or create it
    const groupHeader = "# Добавленные";
    const idx = lines.findIndex(l => l.trim() === groupHeader);

    if (idx !== -1) {
        lines.splice(idx + 1, 0, domain);
    } else {
        // Add at the end, separating with a blank line
        if (lines[lines.length - 1] !== "") lines.push("");
        lines.push(groupHeader, domain, "");
    }

    await writeFile(INDEX_MD, lines.join("\n"), "utf8");
    return "added";
}

const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);

    // ── API: POST /api/domain ─────────────────────────────────────────────────
    if (req.method === "POST" && url.pathname === "/api/domain") {
        let body = "";
        for await (const chunk of req) body += chunk;
        let parsed;
        try { parsed = JSON.parse(body); } catch { return json(res, 400, { error: "Invalid JSON" }); }

        const raw = typeof parsed.domain === "string" ? parsed.domain.trim() : "";
        const domain = normalizeDomain(raw);

        if (!domain || !isDomain(domain)) {
            return json(res, 400, { error: "Invalid domain" });
        }

        const result = await addDomain(domain);
        return json(res, 200, { result, domain });
    }

    // ── Static files ──────────────────────────────────────────────────────────
    if (req.method !== "GET") {
        res.writeHead(405); res.end();
        return;
    }

    let pathname = url.pathname === "/" ? "/check.html" : url.pathname;

    // Restrict to files inside ROOT only (prevent path traversal)
    const filePath = path.resolve(ROOT, "." + pathname);
    if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
        res.writeHead(403); res.end();
        return;
    }

    try {
        const data = await readFile(filePath);
        res.writeHead(200, {
            "Content-Type": MIME[ext(filePath)] ?? "application/octet-stream",
            "Cache-Control": "no-cache",
        });
        res.end(data);
    } catch {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
    }
});

server.listen(PORT, "127.0.0.1", () => {
    const url = `http://localhost:${PORT}/`;
    console.log(`Server: ${url}`);

    // Open browser
    const cmd =
        process.platform === "win32" ? `start "" "${url}"` :
            process.platform === "darwin" ? `open "${url}"` :
                `xdg-open "${url}"`;

    exec(cmd, (err) => { if (err) console.warn("Could not open browser:", err.message); });
});
