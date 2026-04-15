#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseIndexDomains } from "./lib/domains.mjs";
import { generateAmneziaEntries, formatAmneziaJson } from "./lib/amnezia-generator.mjs";
import { generateTrustTunnelContent } from "./lib/trusttunnel-generator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const PATHS = {
    index: path.join(repoRoot, "index.md"),
    amnezia: path.join(repoRoot, "amnesia", "amnezia_sites.json"),
    trustTunnel: path.join(repoRoot, "trusttunnel", "index.toml"),
};

async function main() {
    const [indexContent, trustTunnelContent] = await Promise.all([
        readFile(PATHS.index, "utf8"),
        readFile(PATHS.trustTunnel, "utf8"),
    ]);

    const domains = parseIndexDomains(indexContent);
    if (!domains.length) {
        throw new Error("No valid domains found in index.md");
    }

    const amneziaEntries = await generateAmneziaEntries(domains);
    const nextAmnezia = formatAmneziaJson(amneziaEntries);

    // Full regeneration: keep header comments in TOML, replace exclusions list content.
    const nextTrustTunnel = generateTrustTunnelContent(trustTunnelContent, domains);

    await Promise.all([
        writeFile(PATHS.amnezia, nextAmnezia, "utf8"),
        writeFile(PATHS.trustTunnel, nextTrustTunnel, "utf8"),
    ]);

    console.log(`Updated ${PATHS.amnezia}`);
    console.log(`Updated ${PATHS.trustTunnel}`);
    console.log(`Managed domains (${domains.length}): ${domains.join(", ")}`);
}

main().catch((error) => {
    console.error(error.message || error);
    process.exit(1);
});
