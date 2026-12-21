import type {ApiTicketack_screening} from "~/_utils/apiTicketack";

const ticketackApiBaseUrl = "https://lecinematographe-engine.ticketack.com/api"
const FIRST_YEAR = 2010

async function fetchYear(token: string, year: number): Promise<ApiTicketack_screening[]> {
    const start = new Date(Date.UTC(year, 0, 1)).toISOString()
    const stop = new Date(Date.UTC(year + 1, 0, 1)).toISOString()
    const url = `${ticketackApiBaseUrl}/screenings?start_at_gte=${encodeURIComponent(start)}&stop_at_lte=${encodeURIComponent(stop)}`
    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "x-api-key": token,
        },
    })
    if (!response.ok) {
        throw new Error(`Ticketack ${response.status}`)
    }
    const data = await response.json()
    if (!Array.isArray(data)) {
        throw new Error("Ticketack: réponse inattendue")
    }
    return data as ApiTicketack_screening[]
}

export async function fetchArchiveScreenings(token: string): Promise<ApiTicketack_screening[]> {
    if (!token) throw new Error("Token Ticketack manquant")
    const years: number[] = []
    for (let year = FIRST_YEAR; year <= new Date().getFullYear(); year++) years.push(year)

    const queue = [...years]
    const chunks: ApiTicketack_screening[][] = []

    async function worker() {
        while (queue.length) {
            const year = queue.shift()
            if (year == null) return
            chunks.push(await fetchYear(token, year))
        }
    }

    await Promise.all(Array.from({length: 4}, worker))
    return chunks.flat()
}
