import { resolveDomainIp } from "./dns.mjs";

export async function generateAmneziaEntries(domains) {
    const entries = [];

    for (const domain of domains) {
        const ip = await resolveDomainIp(domain);
        if (!ip) {
            console.warn(`WARN: No IPv4 found for ${domain}; skipped in amnezia output.`);
            continue;
        }

        entries.push({ hostname: domain, ip });
        entries.push({ hostname: `*.${domain}`, ip });
    }

    return entries;
}

export function formatAmneziaJson(entries) {
    return `${JSON.stringify(entries, null, 4)}\n`;
}
