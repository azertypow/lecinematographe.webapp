import type {ApiTicketack_screening, ApiTickettack_film} from "~/_utils/apiTicketack";
import LECINEMATOGRAPHE_API_IDS from "~/_utils/LECINEMATOGRAPHE_API_IDS";
import {getCountryName} from "~/_utils/getCountryName";
import {getLanguageName} from "~/_utils/getLanguageName";

/**
 * Type de séance : champ demandé à Kronos, pas encore exposé par Ticketack.
 * Dès qu'une séance porte `opaque.session_type` (texte, {fr} ou liste),
 * le filtre et l'affichage s'activent sans liste codée en dur.
 */
const SESSION_TYPE_KEYS = ["session_type", "type_seance", "screening_type", "session_types"] as const

export type ArchiveScreening = {
    id: string
    startAt: string
    sessionTypes: string[]
}

export type ArchiveFilm = {
    id: string
    title: string
    originalTitle: string
    directors: string[]
    year: number | null
    countries: string[]
    duration: number | null
    originalLanguages: string[]
    posterUrl: string | null
    screenings: ArchiveScreening[]
    searchText: string
}

export type ArchiveFilters = {
    year: number | null
    months: number[]
    decade: number | null
    countries: string[]
    languages: string[]
    sessionTypes: string[]
}

export type ArchiveSortKey = "title" | "director" | "year" | "date" | "country" | "language" | "sessionType"
export type ArchiveSortDirection = "asc" | "desc"
export type ArchiveSort = {key: ArchiveSortKey, direction: ArchiveSortDirection}

export const ARCHIVE_SORT_COLUMNS: {key: ArchiveSortKey, label: string}[] = [
    {key: "date", label: "Date de projection"},
    {key: "title", label: "Titre"},
    {key: "director", label: "Cinéaste"},
    {key: "year", label: "Année de réalisation"},
    {key: "country", label: "Pays"},
    {key: "language", label: "Langue originale"},
    {key: "sessionType", label: "Type de séance"},
]

export function defaultArchiveSort(): ArchiveSort {
    return {key: "date", direction: "desc"}
}

export function nextArchiveSort(current: ArchiveSort, key: ArchiveSortKey): ArchiveSort {
    if (current.key === key) {
        return {key, direction: current.direction === "asc" ? "desc" : "asc"}
    }
    return {key, direction: "asc"}
}

export type ArchiveFilmView = {
    film: ArchiveFilm
    reference: ArchiveScreening
    matching: ArchiveScreening[]
}

export type ArchiveFacets = {
    years: number[]
    decades: number[]
    countries: {code: string, label: string}[]
    languages: string[]
    sessionTypes: string[]
    monthsByYear: Record<number, number[]>
}

export const emptyArchiveFilters = (): ArchiveFilters => ({
    year: null,
    months: [],
    decade: null,
    countries: [],
    languages: [],
    sessionTypes: [],
})

export function normalizeSearch(text: string): string {
    return text
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .trim()
}

export function monthName(month: number): string {
    return new Intl.DateTimeFormat("fr-CH", {month: "long", timeZone: "UTC"})
        .format(new Date(Date.UTC(2020, month - 1, 15)))
}

export function zurichParts(iso: string): {year: number, month: number} {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Zurich",
        year: "numeric",
        month: "numeric",
    }).formatToParts(new Date(iso))
    return {
        year: Number(parts.find(part => part.type === "year")?.value),
        month: Number(parts.find(part => part.type === "month")?.value),
    }
}

export function formatArchiveDate(iso: string): string {
    return new Intl.DateTimeFormat("fr-CH", {
        timeZone: "Europe/Zurich",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date(iso))
}

export function formatArchiveMonth(iso: string): string {
    return new Intl.DateTimeFormat("fr-CH", {
        timeZone: "Europe/Zurich",
        month: "long",
        year: "numeric",
    }).format(new Date(iso))
}

export function filmCountLabel(count: number): string {
    return `${count} film${count > 1 ? "s" : ""}`
}

function textValue(value: unknown): string {
    if (typeof value === "string") return value.trim()
    if (value && typeof value === "object" && "fr" in value && typeof value.fr === "string") {
        return value.fr.trim()
    }
    return ""
}

function textList(value: unknown): string[] {
    if (Array.isArray(value)) {
        return value.flatMap(textList).filter(Boolean)
    }
    const text = textValue(value)
    return text ? [text] : []
}

export function sessionTypesFromScreening(screening: ApiTicketack_screening): string[] {
    const opaque = screening.opaque as Record<string, unknown> | undefined
    if (!opaque) return []
    const found = new Set<string>()
    for (const key of SESSION_TYPE_KEYS) {
        for (const label of textList(opaque[key])) found.add(label)
    }
    return [...found]
}

function languageLabels(value: unknown): string[] {
    if (!value) return []
    if (typeof value === "string") {
        const name = getLanguageName(value)
        return name.translated ? [name.value] : []
    }
    if (Array.isArray(value)) return [...new Set(value.flatMap(languageLabels))]
    if (typeof value === "object") {
        const record = value as {fr?: string, iso2?: string}
        if (record.iso2) {
            const name = getLanguageName(record.iso2)
            if (name.translated) return [name.value]
        }
        if (record.fr && record.fr.trim().length > 3) return [record.fr.trim()]
    }
    return []
}

function countryCode(value: unknown): string {
    if (typeof value === "string") return value.trim().toUpperCase()
    if (value && typeof value === "object" && "iso2" in value && typeof value.iso2 === "string") {
        return value.iso2.trim().toUpperCase()
    }
    return ""
}

function posterUrl(film: ApiTickettack_film): string | null {
    const posters = film.opaque?.posters || []
    const poster = posters.find(item => item.type === "poster")
        || posters.find(item => item.type === "movie")
        || posters.find(item => item.type !== "banner")
        || posters[0]
    return poster?.url || null
}

function directorNames(film: ApiTickettack_film): string[] {
    return (film.opaque?.people || [])
        .filter(person => person.activity?.toLowerCase() === "director")
        .map(person => `${person.firstname || ""} ${person.lastname || ""}`.trim())
        .filter(Boolean)
}

function isPlaceholder(screening: ApiTicketack_screening): boolean {
    return (screening.sections || []).some(section => section._id === LECINEMATOGRAPHE_API_IDS)
}

export function buildArchive(screenings: ApiTicketack_screening[], now = new Date()): ArchiveFilm[] {
    const films = new Map<string, ArchiveFilm>()
    const seenScreenings = new Set<string>()

    for (const screening of screenings) {
        if (!screening?._id || seenScreenings.has(screening._id)) continue
        const start = new Date(screening.start_at)
        if (Number.isNaN(start.getTime()) || start >= now) continue
        if (isPlaceholder(screening)) continue
        const source = screening.films?.[0]
        if (!source?._id) continue
        seenScreenings.add(screening._id)

        const entry = films.get(source._id) || {
            id: source._id,
            title: "",
            originalTitle: "",
            directors: [],
            year: null,
            countries: [],
            duration: null,
            originalLanguages: [],
            posterUrl: null,
            screenings: [],
            searchText: "",
        }

        entry.screenings.push({
            id: screening._id,
            startAt: screening.start_at,
            sessionTypes: sessionTypesFromScreening(screening),
        })

        const newest = entry.screenings.reduce((latest, item) => item.startAt > latest ? item.startAt : latest, "")
        const prefersNewest = screening.start_at === newest
        const title = textValue(source.title?.fr) || textValue(source.title?.original)
        const original = textValue(source.title?.original)
        const directors = directorNames(source)
        const year = typeof source.opaque?.year === "number" && source.opaque.year > 0 ? source.opaque.year : null
        const countries = [...new Set((source.opaque?.countries || []).map(countryCode).filter(Boolean))]
        const duration = typeof source.opaque?.duration === "number" && source.opaque.duration > 0 ? source.opaque.duration : null
        const languages = languageLabels(source.opaque?.languages?.original)
        const poster = posterUrl(source)
        const keep = (current: string, incoming: string) => prefersNewest ? (incoming || current) : (current || incoming)
        entry.title = keep(entry.title, title)
        entry.originalTitle = keep(entry.originalTitle, original && original !== (title || entry.title) ? original : "")
        if (prefersNewest ? directors.length : !entry.directors.length) entry.directors = directors.length ? directors : entry.directors
        if (prefersNewest ? year : entry.year == null) entry.year = year ?? entry.year
        if (prefersNewest ? countries.length : !entry.countries.length) entry.countries = countries.length ? countries : entry.countries
        if (prefersNewest ? duration : entry.duration == null) entry.duration = duration ?? entry.duration
        if (prefersNewest ? languages.length : !entry.originalLanguages.length) entry.originalLanguages = languages.length ? languages : entry.originalLanguages
        entry.posterUrl = keep(entry.posterUrl || "", poster || "") || null

        films.set(source._id, entry)
    }

    for (const film of films.values()) {
        film.screenings.sort((a, b) => b.startAt.localeCompare(a.startAt))
        const countryLabels = film.countries.map(code => getCountryName(code).value)
        film.searchText = normalizeSearch([
            film.title,
            film.originalTitle,
            film.directors.join(" "),
            countryLabels.join(" "),
            film.screenings.flatMap(screening => screening.sessionTypes).join(" "),
        ].filter(Boolean).join(" "))
    }

    return [...films.values()]
}

function displayedText(view: ArchiveFilmView, key: ArchiveSortKey): string {
    if (key === "title") return view.film.title
    if (key === "director") return view.film.directors.join(", ")
    if (key === "country") return view.film.countries.map(code => getCountryName(code).value).join(", ")
    if (key === "language") return view.film.originalLanguages.join(", ")
    if (key === "sessionType") return view.reference.sessionTypes.join(", ")
    return ""
}

function compareFilled(order: number, direction: ArchiveSortDirection): number {
    return direction === "asc" ? order : -order
}

function compareText(a: string, b: string, direction: ArchiveSortDirection): number {
    const aEmpty = !normalizeSearch(a)
    const bEmpty = !normalizeSearch(b)
    if (aEmpty || bEmpty) {
        if (aEmpty && bEmpty) return 0
        return aEmpty ? 1 : -1
    }
    return compareFilled(a.localeCompare(b, "fr", {sensitivity: "base"}), direction)
}

function compareYear(a: number | null, b: number | null, direction: ArchiveSortDirection): number {
    if (a == null || b == null) {
        if (a == null && b == null) return 0
        return a == null ? 1 : -1
    }
    return compareFilled(a - b, direction)
}

function compareArchiveViews(a: ArchiveFilmView, b: ArchiveFilmView, sort: ArchiveSort): number {
    const order = sort.key === "year"
        ? compareYear(a.film.year, b.film.year, sort.direction)
        : sort.key === "date"
            ? compareText(a.reference.startAt, b.reference.startAt, sort.direction)
            : compareText(displayedText(a, sort.key), displayedText(b, sort.key), sort.direction)
    if (order !== 0) return order
    return a.film.title.localeCompare(b.film.title, "fr", {sensitivity: "base"})
        || a.film.id.localeCompare(b.film.id)
}

function sessionFiltersActive(filters: ArchiveFilters): boolean {
    return filters.year != null || filters.sessionTypes.length > 0
}

function screeningMatches(screening: ArchiveScreening, filters: ArchiveFilters): boolean {
    const parts = zurichParts(screening.startAt)
    if (filters.year != null && parts.year !== filters.year) return false
    if (filters.year != null && filters.months.length > 0 && !filters.months.includes(parts.month)) return false
    if (filters.sessionTypes.length > 0 && !screening.sessionTypes.some(type => filters.sessionTypes.includes(type))) {
        return false
    }
    return true
}

export function queryArchive(
    films: ArchiveFilm[],
    filters: ArchiveFilters,
    query: string,
    sort: ArchiveSort,
): ArchiveFilmView[] {
    const needle = normalizeSearch(query)
    const views: ArchiveFilmView[] = []

    for (const film of films) {
        if (filters.decade != null) {
            if (film.year == null || Math.floor(film.year / 10) * 10 !== filters.decade) continue
        }
        if (filters.countries.length > 0 && !film.countries.some(code => filters.countries.includes(code))) continue
        if (filters.languages.length > 0 && !film.originalLanguages.some(language => filters.languages.includes(language))) continue
        if (needle && !film.searchText.includes(needle)) continue

        const matching = sessionFiltersActive(filters)
            ? film.screenings.filter(screening => screeningMatches(screening, filters))
            : film.screenings
        if (matching.length === 0) continue
        const reference = matching.reduce((latest, screening) => screening.startAt > latest.startAt ? screening : latest)
        views.push({film, reference, matching})
    }

    views.sort((a, b) => compareArchiveViews(a, b, sort))

    return views
}

export function archiveFacets(films: ArchiveFilm[]): ArchiveFacets {
    const years = new Set<number>()
    const decades = new Set<number>()
    const countries = new Map<string, string>()
    const languages = new Set<string>()
    const sessionTypes = new Set<string>()
    const monthsByYear: Record<number, Set<number>> = {}

    for (const film of films) {
        if (film.year != null) decades.add(Math.floor(film.year / 10) * 10)
        for (const code of film.countries) countries.set(code, getCountryName(code).value)
        for (const language of film.originalLanguages) languages.add(language)
        for (const screening of film.screenings) {
            const parts = zurichParts(screening.startAt)
            years.add(parts.year)
            monthsByYear[parts.year] ||= new Set()
            monthsByYear[parts.year].add(parts.month)
            for (const type of screening.sessionTypes) sessionTypes.add(type)
        }
    }

    return {
        years: [...years].sort((a, b) => b - a),
        decades: [...decades].sort((a, b) => b - a),
        countries: [...countries.entries()]
            .map(([code, label]) => ({code, label}))
            .sort((a, b) => a.label.localeCompare(b.label, "fr")),
        languages: [...languages].sort((a, b) => a.localeCompare(b, "fr")),
        sessionTypes: [...sessionTypes].sort((a, b) => a.localeCompare(b, "fr")),
        monthsByYear: Object.fromEntries(
            Object.entries(monthsByYear).map(([year, months]) => [year, [...months].sort((a, b) => a - b)])
        ),
    }
}

export function filtersAreActive(filters: ArchiveFilters): boolean {
    return filters.year != null
        || filters.months.length > 0
        || filters.decade != null
        || filters.countries.length > 0
        || filters.languages.length > 0
        || filters.sessionTypes.length > 0
}
