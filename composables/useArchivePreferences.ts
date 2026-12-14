export type ArchiveDisplayKey =
    | "thumbnail"
    | "title"
    | "director"
    | "year"
    | "country"
    | "duration"
    | "language"
    | "sessionType"
    | "date"

export type ArchiveMode = "grid" | "list"

export const ARCHIVE_LIST_COLUMNS: {key: ArchiveDisplayKey, label: string, locked?: boolean}[] = [
    {key: "thumbnail", label: "Miniature", locked: true},
    {key: "title", label: "Titre du film", locked: true},
    {key: "director", label: "Cinéaste", locked: true},
    {key: "year", label: "Année de réalisation"},
    {key: "date", label: "Date de projection"},
    {key: "country", label: "Pays"},
    {key: "language", label: "Langue originale"},
    {key: "sessionType", label: "Type de séance"},
]

export const ARCHIVE_CUSTOM_COLUMNS = ARCHIVE_LIST_COLUMNS.filter(field => !field.locked)

const DEFAULT_DISPLAY: Record<ArchiveDisplayKey, boolean> = {
    thumbnail: true,
    title: true,
    director: true,
    year: false,
    country: false,
    duration: false,
    language: false,
    sessionType: false,
    date: true,
}

const VIEW_KEY = "lc.archives.view"
const DISPLAY_KEY = "lc.archives.display"

function defaultDisplay(): Record<ArchiveDisplayKey, boolean> {
    return {...DEFAULT_DISPLAY}
}

export function normalizeDisplay(saved: unknown): Record<ArchiveDisplayKey, boolean> {
    const display = defaultDisplay()
    if (!saved || typeof saved !== "object") return display
    const record = saved as Record<string, unknown>
    for (const field of ARCHIVE_CUSTOM_COLUMNS) {
        if (typeof record[field.key] === "boolean") display[field.key] = record[field.key]
    }
    display.thumbnail = true
    display.title = true
    display.director = true
    return display
}

function readDisplay(): Record<ArchiveDisplayKey, boolean> {
    if (typeof window === "undefined") return defaultDisplay()
    try {
        return normalizeDisplay(JSON.parse(localStorage.getItem(DISPLAY_KEY) || "null"))
    } catch {
        return defaultDisplay()
    }
}

function readMode(): ArchiveMode {
    if (typeof window === "undefined") return "grid"
    try {
        return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid"
    } catch {
        return "grid"
    }
}

export function useArchivePreferences() {
    const mode = ref<ArchiveMode>(readMode())
    const display = ref<Record<ArchiveDisplayKey, boolean>>(readDisplay())

    watch(mode, value => {
        if (typeof window === "undefined") return
        try { localStorage.setItem(VIEW_KEY, value) } catch { /* préférence locale seulement */ }
    })

    watch(display, value => {
        if (typeof window === "undefined") return
        try { localStorage.setItem(DISPLAY_KEY, JSON.stringify(value)) } catch { /* préférence locale seulement */ }
    }, {deep: true})

    function toggleField(key: ArchiveDisplayKey) {
        if (ARCHIVE_LIST_COLUMNS.find(field => field.key === key)?.locked) return
        display.value = {...display.value, [key]: !display.value[key]}
    }

    function resetDisplay() {
        display.value = defaultDisplay()
    }

    return {mode, display, toggleField, resetDisplay}
}
