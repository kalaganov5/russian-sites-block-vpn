export function normalizeDomain(line) {
    return line.trim().toLowerCase();
}

export function isDomain(value) {
    return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(value);
}

export function parseIndexDomains(indexContent) {
    const domains = [];
    const seen = new Set();

    for (const rawLine of indexContent.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) {
            continue;
        }

        const domain = normalizeDomain(line);
        if (!isDomain(domain)) {
            continue;
        }

        if (!seen.has(domain)) {
            seen.add(domain);
            domains.push(domain);
        }
    }

    return domains;
}

export function expandWithWildcards(domains) {
    const values = [];
    for (const domain of domains) {
        values.push(domain, `*.${domain}`);
    }
    return values;
}
