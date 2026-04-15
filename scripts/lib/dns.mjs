import dns from "node:dns/promises";

const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

function ipv4ToInt(ip) {
    return ip
        .split(".")
        .map((part) => Number(part))
        .reduce((acc, octet) => (acc << 8) + octet, 0) >>> 0;
}

function pickStableIp(ips) {
    if (!ips.length) {
        return null;
    }

    const sorted = [...ips].sort((a, b) => ipv4ToInt(a) - ipv4ToInt(b));
    return sorted[0];
}

async function queryDoh(name, endpoint) {
    const url = `${endpoint}?name=${encodeURIComponent(name)}&type=A`;
    const response = await fetch(url, {
        headers: {
            accept: "application/dns-json",
        },
    });

    if (!response.ok) {
        throw new Error(`DoH request failed: ${response.status}`);
    }

    const data = await response.json();
    const answers = Array.isArray(data.Answer) ? data.Answer : [];

    return [...new Set(
        answers
            .filter((item) => item && item.type === 1 && typeof item.data === "string")
            .map((item) => item.data.trim())
            .filter((value) => IPV4_RE.test(value))
    )];
}

export async function resolveDomainIp(domain) {
    const endpoints = [
        "https://cloudflare-dns.com/dns-query",
        "https://dns.google/resolve",
    ];

    for (const endpoint of endpoints) {
        try {
            const ips = await queryDoh(domain, endpoint);
            const selected = pickStableIp(ips);
            if (selected) {
                return selected;
            }
        } catch {
            // Try the next resolver endpoint.
        }
    }

    try {
        const ips = await dns.resolve4(domain);
        const selected = pickStableIp(ips);
        if (selected) {
            return selected;
        }
    } catch {
        // Return null below.
    }

    return null;
}
