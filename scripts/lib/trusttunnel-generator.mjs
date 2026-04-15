import { expandWithWildcards } from "./domains.mjs";

function formatTomlExclusions(values) {
    const rows = values.map((item) => `    \"${item}\",`);
    return `exclusions = [\n${rows.join("\n")}\n]`;
}

export function generateTrustTunnelContent(trustTunnelContent, domains) {
    const exclusionsBlockMatch = trustTunnelContent.match(/exclusions\s*=\s*\[(?<body>[\s\S]*?)\]/m);
    if (!exclusionsBlockMatch) {
        throw new Error("Unable to locate exclusions block in trusttunnel/index.toml");
    }

    const generatedExclusions = expandWithWildcards(domains);
    const newExclusionsBlock = formatTomlExclusions(generatedExclusions);

    return (
        trustTunnelContent.slice(0, exclusionsBlockMatch.index) +
        newExclusionsBlock +
        trustTunnelContent.slice(exclusionsBlockMatch.index + exclusionsBlockMatch[0].length)
    );
}
