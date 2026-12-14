import type {ArchiveFilm} from "~/_utils/archiveCatalog";
import {buildArchive} from "~/_utils/archiveCatalog";
import {fetchArchiveScreenings} from "~/_utils/archiveFetch";

const STORAGE_KEY = "lc.archives.catalog.v3"
const TTL = 6 * 60 * 60 * 1000

type ArchiveCache = {
    savedAt: number
    films: ArchiveFilm[]
}

function readCache(): ArchiveCache | null {
    if (!import.meta.client) return null
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw) as ArchiveCache
        if (!parsed || !Array.isArray(parsed.films) || typeof parsed.savedAt !== "number") return null
        return parsed
    } catch {
        return null
    }
}

function writeCache(films: ArchiveFilm[]) {
    if (!import.meta.client) return
    try {
        const payload: ArchiveCache = {savedAt: Date.now(), films}
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
        // Le catalogue reste disponible pour la visite en cours.
    }
}

let pending: Promise<void> | null = null

export function useArchiveCatalog() {
    const films = useState<ArchiveFilm[] | null>("archiveFilms", () => null)
    const status = useState<"idle" | "loading" | "ready" | "error">("archiveStatus", () => "idle")
    const fromCache = useState("archiveFromCache", () => false)
    const token = useRuntimeConfig().public.lecinematographeEngineToken

    async function load() {
        if (pending) return pending
        pending = loadCatalog().finally(() => {
            pending = null
        })
        return pending
    }

    async function loadCatalog() {
        const cache = readCache()
        const fresh = cache != null && Date.now() - cache.savedAt < TTL
        if (cache && films.value == null) {
            films.value = cache.films
            fromCache.value = true
            status.value = fresh ? "ready" : "loading"
        }
        if (fresh && films.value) {
            status.value = "ready"
            fromCache.value = false
            return
        }
        if (films.value == null) status.value = "loading"

        try {
            const screenings = await fetchArchiveScreenings(token)
            const next = buildArchive(screenings)
            if (next.length === 0 && films.value && films.value.length > 0) {
                status.value = "ready"
                fromCache.value = true
                return
            }
            films.value = next
            fromCache.value = false
            status.value = "ready"
            writeCache(next)
        } catch (error) {
            console.error(error)
            if (films.value && films.value.length > 0) {
                status.value = "ready"
                fromCache.value = true
                return
            }
            status.value = "error"
        }
    }

    return {films, status, fromCache, load}
}
