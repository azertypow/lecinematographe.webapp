import {createHmac, timingSafeEqual, randomBytes} from "node:crypto"

export const ARCHIVE_PREVIEW_COOKIE = "lc_archive_preview"
export const ARCHIVE_PREVIEW_MAX_ATTEMPTS = 5
export const ARCHIVE_PREVIEW_WINDOW_MS = 15 * 60 * 1000
export const ARCHIVE_PREVIEW_SESSION_MS = 12 * 60 * 60 * 1000

type AttemptState = {
    count: number
    resetAt: number
}

const attempts = new Map<string, AttemptState>()

export function archivePreviewPassword(): string {
    return process.env.ARCHIVE_DEVELOPPEMENT_PASSWORD || ""
}

export function archivePreviewSecret(): string {
    return process.env.ARCHIVE_DEVELOPPEMENT_SECRET || archivePreviewPassword() || "local-archive-preview"
}

export function passwordsMatch(input: string, expected: string): boolean {
    const left = Buffer.from(input)
    const right = Buffer.from(expected)
    if (left.length !== right.length) {
        timingSafeEqual(right, right)
        return false
    }
    return timingSafeEqual(left, right)
}

export function signArchivePreviewSession(expiresAt: number, secret: string): string {
    const payload = `${expiresAt}.${randomBytes(8).toString("hex")}`
    const signature = createHmac("sha256", secret).update(payload).digest("hex")
    return `${payload}.${signature}`
}

export function verifyArchivePreviewSession(token: string | undefined, secret: string): boolean {
    if (!token) return false
    const parts = token.split(".")
    if (parts.length !== 3) return false
    const [expiresAt, nonce, signature] = parts
    const payload = `${expiresAt}.${nonce}`
    const expected = createHmac("sha256", secret).update(payload).digest("hex")
    const left = Buffer.from(signature)
    const right = Buffer.from(expected)
    if (left.length !== right.length || !timingSafeEqual(left, right)) return false
    return Number(expiresAt) > Date.now()
}

export function archivePreviewClientKey(ip: string | undefined): string {
    return ip || "unknown"
}

export function archivePreviewIsLocked(key: string): boolean {
    const state = attempts.get(key)
    if (!state) return false
    if (Date.now() > state.resetAt) {
        attempts.delete(key)
        return false
    }
    return state.count >= ARCHIVE_PREVIEW_MAX_ATTEMPTS
}

export function archivePreviewRegisterFailure(key: string): void {
    const now = Date.now()
    const state = attempts.get(key)
    if (!state || now > state.resetAt) {
        attempts.set(key, {count: 1, resetAt: now + ARCHIVE_PREVIEW_WINDOW_MS})
        return
    }
    state.count += 1
}

export function archivePreviewClearFailures(key: string): void {
    attempts.delete(key)
}

export function archivePreviewLoginPage(options: {error?: string; locked?: boolean}): string {
    const error = options.locked
        ? "Trop de tentatives. Réessayez plus tard."
        : options.error || ""
    return `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow, noarchive">
    <title>Archives — Le Cinématographe</title>
    <style>
        @font-face {
            font-family: "DIN Dong";
            src: url("/fonts/DINdong.woff2") format("woff2");
            font-weight: 400;
            font-style: normal;
        }
        * { box-sizing: border-box; }
        html, body {
            margin: 0;
            min-height: 100%;
            background: #000;
            color: #fff;
            font-family: "DIN Dong", Arial, sans-serif;
        }
        main {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 2rem 1.25rem;
        }
        img {
            display: block;
            width: min(280px, 78vw);
            height: auto;
            margin-bottom: 2.5rem;
        }
        form {
            width: min(320px, 100%);
            display: flex;
            flex-direction: column;
            gap: 0.85rem;
        }
        label {
            font-size: 0.78rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
        input {
            width: 100%;
            min-height: 48px;
            padding: 0 0.85rem;
            border: 1px solid #fff;
            background: #000;
            color: #fff;
            font: inherit;
        }
        button {
            min-height: 48px;
            border: 0;
            background: #fff;
            color: #000;
            font: inherit;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            cursor: pointer;
        }
        .error {
            min-height: 1.2em;
            margin: 0;
            color: #fff;
            font-size: 0.85rem;
        }
    </style>
</head>
<body>
    <main>
        <img src="/images/leCinematographe-logo_type--white.svg" alt="Le Cinématographe">
        <form method="post" action="/archive-developpement">
            <label for="archive-password">Mot de passe</label>
            <input id="archive-password" name="password" type="password" autocomplete="current-password" required>
            <button type="submit">Accéder aux archives</button>
            <p class="error" role="alert">${error}</p>
        </form>
    </main>
</body>
</html>`
}
