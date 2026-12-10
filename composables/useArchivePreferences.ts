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

export const ARCHIVE_DISPLAY_FIELDS: {key: ArchiveDisplayKey, label: string}[] = [
    {key: "thumbnail", label: "Miniature"},
    {key: "title", label: "Titre"},
    {key: "director", label: "Cinéaste"},
    {key: "year", label: "Année de réalisation"},
    {key: "country", label: "Pays"},
    {key: "duration", label: "Durée"},
    {key: "language", label: "Langue originale"},
    {key: "sessionType", label: "Type de séance"},
    {key: "date", label: "Date de projection"},
]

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

function readDisplay(): Record<ArchiveDisplayKey, boolean> {
    const display = defaultDisplay()
    if (!import.meta.client) return display
    try {
        const saved = JSON.parse(localStorage.getItem(DISPLAY_KEY) || "null") as Partial<Record<ArchiveDisplayKey, boolean>> | null
        if (!saved || typeof saved !== "object") return display
        for (const field of ARCHIVE_DISPLAY_FIELDS) {
            if (typeof saved[field.key] === "boolean") display[field.key] = saved[field.key] as boolean
        }
    } catch {
        return defaultDisplay()
    }
    return display
}

function readMode(): ArchiveMode {
    if (!import.meta.client) return "grid"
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
        if (!import.meta.client) return
        try { localStorage.setItem(VIEW_KEY, value) } catch { /* préférence locale seulement */ }
    })

    watch(display, value => {
        if (!import.meta.client) return
        try { localStorage.setItem(DISPLAY_KEY, JSON.stringify(value)) } catch { /* préférence locale seulement */ }
    }, {deep: true})

    function toggleField(key: ArchiveDisplayKey) {
        display.value = {...display.value, [key]: !display.value[key]}
    }

    function resetDisplay() {
        display.value = defaultDisplay()
    }

    return {mode, display, toggleField, resetDisplay}
}
