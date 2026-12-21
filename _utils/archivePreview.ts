export const ARCHIVE_PREVIEW_PATH = "/archive-developpement"
export const ARCHIVE_PREVIEW_FROM = "archive-developpement"
export const ARCHIVE_PREVIEW_SESSION_URL = "/archive-developpement-session.php"

export function isArchivePreviewPath(path: string): boolean {
    return path === ARCHIVE_PREVIEW_PATH || path === `${ARCHIVE_PREVIEW_PATH}/`
}

export function archivePreviewFilmPath(screeningId: string): string {
    return `/film/${screeningId}?from=${ARCHIVE_PREVIEW_FROM}`
}

export function isArchivePreviewFilmQuery(from: unknown): boolean {
    return from === ARCHIVE_PREVIEW_FROM
}
