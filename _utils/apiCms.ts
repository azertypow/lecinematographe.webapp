export interface IApiCmsPagesList {
    pages: IApiCmsPage[]
}

export interface IApiCmsPage {
    title: string
    slug: string
    subsections: string[]
    show_in_nav: 'true' | 'false'
}

export type KQL_Admin_response = {
    code: string
    result: any
    status: string
}

export async function KQL_Admin({ query, select }: { query: string; select: {[key: string]: string | boolean | { query: string, select: boolean }} }): Promise<KQL_Admin_response> {
    const api = import.meta.dev ? "/__cms/query" : "https://cms.lecinematographe.ch/api/query";

    const headers = {
        "Content-Type": "application/json",
        Accept: "application/json",
    };

    const response = await fetch(api, {
        method: "post",
        body: JSON.stringify({
            query,
            select,
        }),
        headers,
    });

    return await response.json() satisfies KQL_Admin_response[]
}


export type Api_blocks = {
    content: Api_blocks_content,
    "img_srcset": {
        "tiny":     string | null
        "small":    string | null
        "reg":      string | null
        "large":    string | null
        "xxl":      string | null
    }
}

export type Api_blocks_content = {
    type: "textWithTitle"
    id: string
    isHidden: boolean
    content: {
        text: string
    }
} | {
    type: "location"
    id: string
    isHidden: boolean
    content: any[]
} | {
    type: "film-list"
    id: string
    isHidden: boolean
    content: {
        category: 'kids' | 'all' | 'senior'
    }
} | {
    type: "image"
    id: string,
    isHidden: boolean,
    content: {
        "image": string[]
    },
}

export type ArchiveHero = {
    title: string
    images: (string | null)[]
}

const ARCHIVE_HERO_DEFAULT = "Les archives du Cinématographe"

function cmsText(value: unknown): string {
    return typeof value === "string" ? value.trim() : ""
}

function cmsUrl(value: unknown): string | null {
    if (typeof value !== "string" || !value.trim()) return null
    if (value.startsWith("http://") || value.startsWith("https://")) return value
    return `https://cms.lecinematographe.ch${value.startsWith("/") ? value : `/${value}`}`
}

export async function fetchArchiveHero(): Promise<ArchiveHero> {
    const fallback: ArchiveHero = {
        title: ARCHIVE_HERO_DEFAULT,
        images: [null, null, null, null, null, null],
    }

    try {
        const page = await KQL_Admin({
            query: "site.find('archives')",
            select: {
                hero_title: true,
                title: true,
            },
        })
        if (!page?.result) return fallback
        const title = cmsText(page.result.hero_title) || fallback.title

        try {
            const images = await KQL_Admin({
                query: "site.find('archives')",
                select: {
                    image_1: "page.hero_image_1.toFileUrl(1400)",
                    image_2: "page.hero_image_2.toFileUrl(1400)",
                    image_3: "page.hero_image_3.toFileUrl(1400)",
                    image_4: "page.hero_image_4.toFileUrl(1400)",
                    image_5: "page.hero_image_5.toFileUrl(1400)",
                    image_6: "page.hero_image_6.toFileUrl(1400)",
                },
            })
            return {
                title,
                images: [1, 2, 3, 4, 5, 6].map(index => cmsUrl(images?.result?.[`image_${index}`])),
            }
        } catch {
            return {title, images: fallback.images}
        }
    } catch {
        return fallback
    }
}

export type FilmList = {
    id: string; // UUID
    type: "film-list";
    category: "junior" | "senior";
    isHidden: boolean;
    content: Record<string, unknown>; // ou {} si toujours vide
}
