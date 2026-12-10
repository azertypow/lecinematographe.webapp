import assert from "node:assert/strict"
import type {ApiTicketack_screening} from "../_utils/apiTicketack"
import {
    archiveFacets,
    buildArchive,
    defaultArchiveSort,
    nextArchiveSort,
    normalizeSearch,
    queryArchive,
    type ArchiveFilters,
    type ArchiveSort,
} from "../_utils/archiveCatalog"
import {normalizeDisplay} from "../composables/useArchivePreferences"

const placeholder = "d464d8d4-d418-4a6f-aa51-90f92f162420"
const now = new Date("2026-12-10T12:00:00.000Z")

function screening(partial: {
    id: string
    filmId: string
    title: string
    original?: string
    start: string
    year?: number | null
    countries?: string[]
    directors?: {firstname: string, lastname: string}[]
    duration?: number | null
    languages?: unknown
    poster?: string | null
    section?: string
    sessionType?: string
}): ApiTicketack_screening {
    return {
        _id: partial.id,
        start_at: partial.start,
        stop_at: partial.start,
        title: {fr: partial.title, original: partial.original || partial.title},
        films: [{
            _id: partial.filmId,
            title: {fr: partial.title, original: partial.original || partial.title},
            sections: [],
            opaque: {
                type: "movie",
                year: partial.year ?? null,
                duration: partial.duration ?? null,
                countries: partial.countries || [],
                people: (partial.directors || []).map(person => ({...person, activity: "director"})),
                posters: partial.poster ? [{url: partial.poster, type: "poster"}] : [],
                languages: {original: partial.languages || []},
                description: {fr: ""},
            },
        }],
        sections: partial.section ? [{_id: partial.section, name: {fr: "à définir"}}] : [],
        opaque: partial.sessionType ? {session_type: partial.sessionType} : {},
    } as unknown as ApiTicketack_screening
}

const films = buildArchive([
    screening({id: "s1", filmId: "f1", title: "Les Yeux verts", original: "Green Eyes", start: "2025-03-02T18:00:00.000Z", year: 1982, countries: ["JP", "FR"], directors: [{firstname: "Akira", lastname: "Kurosawa"}], duration: 110, languages: ["ja"], poster: "https://img/a.jpg"}),
    screening({id: "s2", filmId: "f1", title: "Les Yeux verts", original: "Green Eyes", start: "2026-01-15T18:00:00.000Z", year: 1982, countries: ["JP", "FR"], directors: [{firstname: "Akira", lastname: "Kurosawa"}], duration: 110, languages: ["ja"], poster: "https://img/a.jpg", sessionType: "Avant-première"}),
    screening({id: "s3", filmId: "f2", title: "Dahomey", start: "2024-11-02T17:00:00.000Z", year: 2024, countries: ["FR", "SN", "BJ"], directors: [{firstname: "Mati", lastname: "Diop"}], languages: [{fr: "Français", iso2: "fr"}]}),
    screening({id: "s4", filmId: "f3", title: "À venir seulement", start: "2026-12-20T18:00:00.000Z", year: 2026, countries: ["CH"]}),
    screening({id: "s5", filmId: "f4", title: "Placeholder", start: "2025-05-01T18:00:00.000Z", section: placeholder, year: 2001}),
    screening({id: "s6", filmId: "f5", title: "Sans affiche", start: "2025-06-01T18:00:00.000Z", year: null, countries: [], languages: []}),
    screening({id: "s7", filmId: "f1", title: "Les Yeux verts", start: "2026-12-20T18:00:00.000Z", year: 1982, countries: ["JP", "FR"]}),
], now)

assert.equal(films.length, 3, "futur seul et placeholder exclus")
const eyes = films.find(film => film.id === "f1")
assert.ok(eyes)
assert.equal(eyes.screenings.length, 2, "le doublon ne garde que les séances passées")
assert.equal(eyes.screenings[0].id, "s2")
assert.equal(eyes.originalTitle, "Green Eyes")
assert.deepEqual(eyes.countries, ["JP", "FR"])
assert.equal(eyes.directors[0], "Akira Kurosawa")
assert.equal(films.find(film => film.id === "f5")?.posterUrl, null)
assert.equal(films.find(film => film.id === "f5")?.year, null)

const none: ArchiveFilters = {year: null, months: [], decade: null, countries: [], languages: [], sessionTypes: []}
const recent: ArchiveSort = defaultArchiveSort()
const title: ArchiveSort = {key: "title", direction: "asc"}
assert.equal(queryArchive(films, none, "yeux", recent)[0]?.film.id, "f1")
assert.equal(queryArchive(films, none, "KUROSAWA", recent).length, 1)
assert.equal(queryArchive(films, none, "japon", title).length, 1)
assert.equal(queryArchive(films, none, "avant-premiere", recent).length, 1)
assert.equal(normalizeSearch("Été"), normalizeSearch("ete"))

const eighties = queryArchive(films, {...none, decade: 1980, year: 2026}, "", recent)
assert.deepEqual(eighties.map(view => view.film.id), ["f1"])
assert.equal(eighties[0].reference.id, "s2")

const japanOrFrance = queryArchive(films, {...none, countries: ["JP", "SN"]}, "", title)
assert.deepEqual(japanOrFrance.map(view => view.film.id), ["f2", "f1"])

const monthAndType = queryArchive(films, {...none, year: 2026, months: [1], sessionTypes: ["Avant-première"]}, "", recent)
assert.equal(monthAndType.length, 1)
assert.equal(monthAndType[0].reference.id, "s2")

const wrongMonth = queryArchive(films, {...none, year: 2026, months: [3], sessionTypes: ["Avant-première"]}, "", recent)
assert.equal(wrongMonth.length, 0, "le mois et le type doivent concerner la même séance")

const facets = archiveFacets(films)
assert.ok(facets.years.includes(2024) && facets.years.includes(2026))
assert.ok(!facets.years.includes(2027))
assert.deepEqual(facets.decades.includes(1980), true)
assert.ok(facets.sessionTypes.includes("Avant-première"))
assert.equal(facets.languages.includes("Japonais") || facets.languages.includes("ja") || facets.languages.length > 0, true)

const noType = buildArchive([
    screening({id: "n1", filmId: "n", title: "Nu", start: "2025-01-01T12:00:00.000Z", year: 2011, languages: ["fr"]}),
], now)
assert.deepEqual(archiveFacets(noType).sessionTypes, [])

const byDirector = queryArchive(films, none, "", {key: "director", direction: "asc"}).map(view => view.film.id)
assert.equal(byDirector.at(-1), "f5", "un cinéaste manquant termine le classement")
assert.equal(byDirector[0], "f1")
const byYear = queryArchive(films, none, "", {key: "year", direction: "asc"}).map(view => view.film.id)
assert.equal(byYear.at(-1), "f5")
assert.equal(byYear[0], "f1")
const newestFirst = queryArchive(films, none, "", recent).map(view => view.film.id)
assert.equal(newestFirst[0], "f1")
assert.deepEqual(nextArchiveSort(recent, "date"), {key: "date", direction: "asc"})
assert.deepEqual(nextArchiveSort(recent, "title"), {key: "title", direction: "asc"})
assert.deepEqual(nextArchiveSort({key: "title", direction: "asc"}, "title"), {key: "title", direction: "desc"})

const legacy = normalizeDisplay({thumbnail: false, title: false, duration: true, year: true, date: false, removed: true})
assert.equal(legacy.thumbnail, true)
assert.equal(legacy.title, true)
assert.equal(legacy.director, true)
assert.equal(legacy.year, true)
assert.equal(legacy.date, false)
assert.equal(legacy.duration, false)

console.log("archives: ok", films.length, "films de test")
