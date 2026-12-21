import {
    ARCHIVE_PREVIEW_COOKIE,
    ARCHIVE_PREVIEW_SESSION_MS,
    archivePreviewClearFailures,
    archivePreviewClientKey,
    archivePreviewIsLocked,
    archivePreviewLoginPage,
    archivePreviewPassword,
    archivePreviewRegisterFailure,
    archivePreviewSecret,
    passwordsMatch,
    signArchivePreviewSession,
    verifyArchivePreviewSession,
} from "../utils/archivePreviewAuth"

function isPreviewPath(path: string): boolean {
    return path === "/archive-developpement" || path === "/archive-developpement/"
}

export default defineEventHandler(async event => {
    const path = getRequestURL(event).pathname
    if (!isPreviewPath(path) && path !== "/archive-developpement-session.php") return

    const password = archivePreviewPassword()
    const secret = archivePreviewSecret()
    const cookie = getCookie(event, ARCHIVE_PREVIEW_COOKIE)
    const authenticated = Boolean(password) && verifyArchivePreviewSession(cookie, secret)

    if (path === "/archive-developpement-session.php") {
        setHeader(event, "X-Robots-Tag", "noindex, nofollow, noarchive")
        setHeader(event, "Cache-Control", "no-store")
        if (!authenticated) {
            throw createError({statusCode: 401, statusMessage: "Unauthorized"})
        }
        return {ok: true}
    }

    setHeader(event, "X-Robots-Tag", "noindex, nofollow, noarchive")
    setHeader(event, "Cache-Control", "no-store")

    if (authenticated) return

    const ip = archivePreviewClientKey(getRequestIP(event, {xForwardedFor: true}))
    let error = ""
    let locked = archivePreviewIsLocked(ip)

    if (event.method === "POST" && !locked) {
        const body = await readBody<{password?: string}>(event).catch(() => ({}))
        const submitted = typeof body?.password === "string" ? body.password : ""
        if (password && passwordsMatch(submitted, password)) {
            archivePreviewClearFailures(ip)
            const expiresAt = Date.now() + ARCHIVE_PREVIEW_SESSION_MS
            setCookie(event, ARCHIVE_PREVIEW_COOKIE, signArchivePreviewSession(expiresAt, secret), {
                httpOnly: true,
                sameSite: "lax",
                secure: !import.meta.dev,
                path: "/",
                maxAge: ARCHIVE_PREVIEW_SESSION_MS / 1000,
            })
            return sendRedirect(event, "/archive-developpement", 303)
        }
        archivePreviewRegisterFailure(ip)
        locked = archivePreviewIsLocked(ip)
        error = "Mot de passe incorrect."
    }

    setHeader(event, "Content-Type", "text/html; charset=utf-8")
    return archivePreviewLoginPage({error, locked})
})
