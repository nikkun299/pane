#!/usr/bin/env node
// Standalone CI sync script for GitHub Releases -> update.nikary.com static mirror.
// Zero external dependencies (Node.js 22+). Can be run directly in GitHub Actions or imported in tests.
import { createHash, createPrivateKey, createPublicKey, randomUUID, sign, verify } from "node:crypto";
import fs from "node:fs";
import { createWriteStream } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const EXTENSIONS = {
    android: ["apk"],
    macos: ["dmg", "pkg"],
    windows: ["exe", "msi", "msix"],
};
const VERSION_PATTERN = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;
const MAX_BYTES = 512 * 1024 * 1024;
const ORIGIN = "https://update.nikary.com";

export function compareVersions(a, b) {
    const left = a.version.split(".").map(Number);
    const right = b.version.split(".").map(Number);
    return right[0] - left[0] || right[1] - left[1] || right[2] - left[2];
}

export function validateRepository(repository) {
    if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repository) || /\/\.{1,2}$/.test(repository)) {
        throw new Error(`Invalid repository format: ${repository}`);
    }
}

export function expectedFilename(appId, version, platform, build, ext) {
    if (
        !/^[a-z][a-z0-9-]*$/.test(appId) ||
        !VERSION_PATTERN.test(version) ||
        !EXTENSIONS[platform]?.includes(ext) ||
        !Number.isSafeInteger(build) ||
        build <= 0
    ) {
        throw new Error(`Invalid artifact parameters: ${appId} ${version} ${platform} b${build}.${ext}`);
    }
    return `${appId}-${version}-${platform}-b${build}.${ext}`;
}

export function signedBytes({ name, size, sha256 }) {
    return Buffer.from(`nikary-v1\n${name}\n${size}\n${sha256}\n`);
}

export function signArtifact(file, privateKeyPem) {
    const key = createPrivateKey(privateKeyPem);
    if (key.asymmetricKeyType !== "ed25519") {
        throw new Error("Signing key must be an Ed25519 private key.");
    }
    return sign(null, signedBytes(file), key).toString("base64");
}

export function verifyArtifact(file, publicKeyPem) {
    const key = createPublicKey(publicKeyPem);
    if (
        key.asymmetricKeyType !== "ed25519" ||
        typeof file.signature !== "string" ||
        !/^[A-Za-z0-9+/]{86}==$/.test(file.signature) ||
        !verify(null, signedBytes(file), key, Buffer.from(file.signature, "base64"))
    ) {
        throw new Error(`Artifact signature verification failed: ${file.name}`);
    }
}

export function resolveKeys({ publicKeyPem, privateKeyPem }) {
    let resolvedPublic = publicKeyPem?.trim() || "";
    const resolvedPrivate = privateKeyPem?.trim() || "";
    if (resolvedPrivate) {
        const priv = createPrivateKey(resolvedPrivate);
        if (priv.asymmetricKeyType !== "ed25519") {
            throw new Error("NIKARY_SIGNING_KEY must be an Ed25519 private key.");
        }
        const derivedPublic = createPublicKey(priv).export({ type: "spki", format: "pem" }).toString().trim();
        if (resolvedPublic && resolvedPublic !== derivedPublic) {
            throw new Error("NIKARY_PUBLIC_KEY does not match NIKARY_SIGNING_KEY.");
        }
        resolvedPublic = derivedPublic;
    }
    if (!resolvedPublic) {
        throw new Error("Either NIKARY_PUBLIC_KEY or NIKARY_SIGNING_KEY must be provided.");
    }
    return { publicKeyPem: resolvedPublic + "\n", privateKeyPem: resolvedPrivate ? resolvedPrivate + "\n" : null };
}

export async function fetchAllStableReleases(repository, { token, request = fetch } = {}) {
    validateRepository(repository);
    const releases = [];
    const headers = { Accept: "application/vnd.github+json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    for (let page = 1; ; page++) {
        const url = `https://api.github.com/repos/${repository}/releases?per_page=100&page=${page}`;
        const response = await request(url, {
            headers,
            redirect: "error",
            signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) {
            throw new Error(`GitHub API error (${response.status}) while listing releases for ${repository}`);
        }
        const rows = await response.json();
        if (!Array.isArray(rows)) throw new Error("Unexpected GitHub releases response.");
        for (const row of rows) {
            if (row.draft || row.prerelease) continue;
            const tag = row.tag_name;
            if (typeof tag !== "string" || !/^v\d+\.\d+\.\d+$/.test(tag)) continue;
            const version = tag.slice(1);
            if (!VERSION_PATTERN.test(version)) continue;
            if (!row.published_at || !Array.isArray(row.assets)) {
                throw new Error(`Incomplete release metadata for ${tag}`);
            }
            releases.push({
                id: row.id,
                tag,
                version,
                publishedAt: row.published_at,
                notes: row.body ?? "",
                assets: row.assets,
            });
        }
        if (!response.headers.get("link")?.includes('rel="next"')) break;
    }
    return releases.sort(compareVersions);
}

export function groupPlatformReleases(appId, allowedPlatforms, releases) {
    const allowed = new Set(allowedPlatforms.map((p) => p.toLowerCase()));
    const groups = new Map();
    const seenTags = new Set();

    for (const release of releases) {
        if (seenTags.has(release.tag)) {
            throw new Error(`Duplicate release tag detected: ${release.tag}`);
        }
        seenTags.add(release.tag);

        const perReleasePlatform = new Set();
        for (const asset of release.assets) {
            if (asset.state !== "uploaded") continue;
            if (!/\.(apk|dmg|pkg|exe|msi|msix)$/i.test(asset.name)) continue;

            const match = /-(macos|android|windows)-b([1-9]\d*)\.([a-z]+)$/i.exec(asset.name);
            if (!match) {
                throw new Error(`Artifact name does not follow <id>-<version>-<platform>-b<build>.<ext>: ${asset.name}`);
            }
            const platform = match[1].toLowerCase();
            if (!allowed.has(platform)) continue;
            if (perReleasePlatform.has(platform)) {
                throw new Error(`Multiple artifacts for ${platform} in ${release.tag}`);
            }
            perReleasePlatform.add(platform);

            const build = Number(match[2]);
            const ext = match[3].toLowerCase();
            const expected = expectedFilename(appId, release.version, platform, build, ext);
            if (asset.name !== expected) {
                throw new Error(`Artifact name mismatch: got ${asset.name}, expected ${expected}`);
            }
            if (!Number.isSafeInteger(asset.size) || asset.size <= 0 || asset.size > MAX_BYTES) {
                throw new Error(`Invalid artifact size for ${asset.name}: ${asset.size}`);
            }

            const sigAsset = release.assets.find((item) => item.state === "uploaded" && item.name === `${asset.name}.sig`) || null;
            const rows = groups.get(platform) ?? [];
            if (rows.length && rows.at(-1).build <= build) {
                throw new Error(`Non-monotonic build number for ${platform}: ${build} after ${rows.at(-1).build}`);
            }
            rows.push({
                releaseId: release.id,
                tag: release.tag,
                version: release.version,
                build,
                publishedAt: release.publishedAt,
                notes: release.notes,
                name: asset.name,
                size: asset.size,
                digest: typeof asset.digest === "string" && /^sha256:[a-f0-9]{64}$/.test(asset.digest)
                    ? asset.digest.slice(7)
                    : null,
                assetId: asset.id,
                downloadUrl: asset.browser_download_url || `https://github.com/${release.repository}/releases/download/${release.tag}/${asset.name}`,
                sigAsset,
            });
            groups.set(platform, rows);
        }
    }
    return groups;
}

async function downloadAndHash(repository, entry, destination, { token, request = fetch }) {
    const url = entry.assetId && token
        ? `https://api.github.com/repos/${repository}/releases/assets/${entry.assetId}`
        : `https://github.com/${repository}/releases/download/${entry.tag}/${entry.name}`;
    const headers = token && entry.assetId
        ? { Accept: "application/octet-stream", Authorization: `Bearer ${token}` }
        : {};
    const response = await request(url, {
        headers,
        redirect: "follow",
        signal: AbortSignal.timeout(300000),
    });
    if (!response.ok) {
        throw new Error(`Failed to download ${entry.name}: HTTP ${response.status}`);
    }

    const hash = createHash("sha256");
    let size = 0;
    await pipeline(
        response.body,
        async function* (source) {
            for await (const chunk of source) {
                size += chunk.length;
                if (size > entry.size || size > MAX_BYTES) {
                    throw new Error(`Downloaded artifact exceeds expected size: ${entry.name}`);
                }
                hash.update(chunk);
                yield chunk;
            }
        },
        createWriteStream(destination, { flags: "wx" }),
    );
    const sha256 = hash.digest("hex");
    if (size !== entry.size) {
        throw new Error(`Size mismatch for ${entry.name}: expected ${entry.size}, got ${size}`);
    }
    if (entry.digest && entry.digest !== sha256) {
        throw new Error(`SHA-256 mismatch for ${entry.name}: expected ${entry.digest}, got ${sha256}`);
    }
    return { size, sha256 };
}

async function downloadSignatureText(repository, entry, { token, request = fetch }) {
    const sig = entry.sigAsset;
    const url = sig.id && token
        ? `https://api.github.com/repos/${repository}/releases/assets/${sig.id}`
        : `https://github.com/${repository}/releases/download/${entry.tag}/${entry.name}.sig`;
    const headers = token && sig.id
        ? { Accept: "application/octet-stream", Authorization: `Bearer ${token}` }
        : {};
    const response = await request(url, {
        headers,
        redirect: "follow",
        signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) {
        throw new Error(`Failed to download signature ${entry.name}.sig: HTTP ${response.status}`);
    }
    const text = (await response.text()).trim();
    if (text.length > 256) throw new Error(`Signature file too large: ${entry.name}.sig`);
    return text;
}

async function uploadSignatureAsset(repository, releaseId, sigName, signatureBase64, { token, request = fetch }) {
    if (!token) {
        throw new Error(`Cannot auto-attach ${sigName} without GITHUB_TOKEN.`);
    }
    const payload = Buffer.from(`${signatureBase64}\n`, "utf8");
    const url = `https://uploads.github.com/repos/${repository}/releases/${releaseId}/assets?name=${encodeURIComponent(sigName)}`;
    const response = await request(url, {
        method: "POST",
        headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/octet-stream",
            "Content-Length": String(payload.length),
        },
        body: payload,
        redirect: "error",
        signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
        throw new Error(`Failed to upload ${sigName} to GitHub Release: HTTP ${response.status}`);
    }
    return response.json();
}

function writeAtomic(file, content) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === content) return;
    const temp = `${file}.${randomUUID()}.tmp`;
    try {
        fs.writeFileSync(temp, content, { encoding: "utf8", flag: "wx" });
        fs.renameSync(temp, file);
    } finally {
        fs.rmSync(temp, { force: true });
    }
}

export const HTACCESS_CONTENT = `# nikary update mirror rules (managed by ci-sync)
Options -Indexes

<IfModule mod_headers.c>
    <FilesMatch "\\.json$">
        Header set Cache-Control "public, max-age=60, must-revalidate"
        Header set X-Content-Type-Options "nosniff"
    </FilesMatch>
    <FilesMatch "\\.(dmg|pkg|apk|exe|msi|msix)$">
        Header set Content-Disposition "attachment"
        Header set X-Content-Type-Options "nosniff"
    </FilesMatch>
</IfModule>

<FilesMatch "\\.(tmp|lock|pem|sig)$">
    Require all denied
</FilesMatch>
`;

export async function runCiSync({
    appId,
    repository,
    platforms,
    outputDir,
    publicKeyPem,
    privateKeyPem,
    token,
    request = fetch,
    attachMissingSignatures = true,
}) {
    if (!/^[a-z][a-z0-9-]*$/.test(appId)) {
        throw new Error(`Invalid appId: ${appId}`);
    }
    if (!Array.isArray(platforms) || !platforms.length) {
        throw new Error("At least one platform must be specified.");
    }
    const keys = resolveKeys({ publicKeyPem, privateKeyPem });
    const releases = await fetchAllStableReleases(repository, { token, request });
    const groups = groupPlatformReleases(appId, platforms, releases);

    const feedsDir = path.join(outputDir, "v1", appId);
    const filesDir = path.join(outputDir, "files", appId);
    fs.mkdirSync(feedsDir, { recursive: true });
    fs.mkdirSync(filesDir, { recursive: true });

    const stagedFiles = new Map();
    const feeds = {};
    const autoSigned = [];

    try {
        for (const platformRaw of platforms) {
            const platform = platformRaw.toLowerCase();
            const rows = groups.get(platform) ?? [];
            if (!rows.length) continue;

            const latestRow = rows[0];
            const finalPath = path.join(filesDir, latestRow.name);
            const tempPath = `${finalPath}.${randomUUID()}.tmp`;
            const { size, sha256 } = await downloadAndHash(repository, latestRow, tempPath, { token, request });
            stagedFiles.set(tempPath, finalPath);

            let signature;
            if (latestRow.sigAsset) {
                signature = await downloadSignatureText(repository, latestRow, { token, request });
            } else if (keys.privateKeyPem) {
                signature = signArtifact({ name: latestRow.name, size, sha256 }, keys.privateKeyPem);
                if (attachMissingSignatures) {
                    await uploadSignatureAsset(repository, latestRow.releaseId, `${latestRow.name}.sig`, signature, {
                        token,
                        request,
                    });
                }
                autoSigned.push(latestRow.name);
            } else {
                throw new Error(
                    `Missing ${latestRow.name}.sig and NIKARY_SIGNING_KEY is not set. Attach .sig or configure NIKARY_SIGNING_KEY.`,
                );
            }

            verifyArtifact({ name: latestRow.name, size, sha256, signature }, keys.publicKeyPem);

            feeds[platform] = {
                schemaVersion: 1,
                appId,
                platform,
                latest: {
                    version: latestRow.version,
                    build: latestRow.build,
                    publishedAt: latestRow.publishedAt,
                    name: latestRow.name,
                    url: `${ORIGIN}/files/${appId}/${latestRow.name}`,
                    size,
                    sha256,
                    signature,
                },
                history: rows.map(({ version, build, publishedAt, notes }) => ({
                    version,
                    build,
                    publishedAt,
                    notes,
                })),
            };
        }

        // All platforms succeeded; commit files and feeds atomically.
        for (const [tempPath, finalPath] of stagedFiles) {
            fs.renameSync(tempPath, finalPath);
        }
        stagedFiles.clear();

        for (const [platform, feed] of Object.entries(feeds)) {
            writeAtomic(path.join(feedsDir, `${platform}.json`), JSON.stringify(feed, null, 4) + "\n");
        }
        writeAtomic(path.join(outputDir, ".htaccess"), HTACCESS_CONTENT);

        return { feeds, autoSigned };
    } finally {
        for (const tempPath of stagedFiles.keys()) {
            fs.rmSync(tempPath, { force: true });
        }
    }
}

async function main() {
    const appId = process.env.APP_ID || process.argv[2];
    const repository = process.env.REPOSITORY || process.argv[3];
    const platformsRaw = process.env.PLATFORMS || process.argv[4];
    const outputDir = path.resolve(process.env.OUTPUT_DIR || process.argv[5] || "dist-update");

    if (!appId || !repository || !platformsRaw) {
        console.error("Usage: APP_ID=pane REPOSITORY=owner/repo PLATFORMS=macos,android [OUTPUT_DIR=dist-update] node ci-sync.js");
        process.exit(1);
    }

    const platforms = platformsRaw.split(",").map((s) => s.trim()).filter(Boolean);
    const result = await runCiSync({
        appId,
        repository,
        platforms,
        outputDir,
        publicKeyPem: process.env.NIKARY_PUBLIC_KEY,
        privateKeyPem: process.env.NIKARY_SIGNING_KEY,
        token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN,
    });

    const summary = Object.values(result.feeds)
        .map((f) => `${f.platform}: v${f.latest.version} (b${f.latest.build}, history=${f.history.length})`)
        .join(", ");
    console.log(`Synced ${appId} -> ${summary || "no stable releases yet"}`);
    if (result.autoSigned.length) {
        console.log(`Auto-signed and attached .sig: ${result.autoSigned.join(", ")}`);
    }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main().catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
}
