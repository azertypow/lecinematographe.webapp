<template>
    <header class="v-app-header app-flex app-flex--row app-flex--justify_space-between app-flex--align_center app-width-gutter"
            :class="{
                'is-open': useMenuIsOpen().value,
                'is-archives': isArchives,
            }"
    >
        <nuxt-link class="v-app-header__logo-container app-flex app-flex--align_center app-flex--nowrap"
                   href="/"
        >
            <img
                v-if="!isArchives"
                class="v-app-header__icon"
                src="../assets/icons/leCinematographe-icon.svg"
                alt=""
            />
            <span v-if="isArchives" class="v-app-header__logos">
                <img
                    class="v-app-header__logo v-app-header__logo--dark"
                    src="../assets/icons/leCinematographe-logo_type.svg"
                    alt="Le Cinématographe"
                />
                <img
                    class="v-app-header__logo v-app-header__logo--light"
                    src="../assets/icons/leCinematographe-logo_type--white.svg"
                    alt=""
                />
            </span>
            <img
                v-else
                class="v-app-header__logo"
                src="../assets/icons/leCinematographe-logo_type--white.svg"
                alt="Le Cinématographe"
            />
        </nuxt-link>
        <nuxt-link
            v-if="isArchives"
            class="v-app-header__eye"
            href="/"
            aria-label="Le Cinématographe"
            @pointerenter="spinEye"
        >
            <canvas ref="eyeCanvas" v-show="eyeReady" aria-hidden="true"></canvas>
            <img
                v-show="!eyeReady"
                class="v-app-header__eye-fallback"
                src="../assets/icons/leCinematographe-icon.svg"
                alt=""
            />
        </nuxt-link>
        <div class="app-flex">
            <button class="app-header__icon-menu app-flex app-flex--gap_large app-flex--align_center"
                :aria-expanded="isArchives ? menuIsOpen : undefined"
                :aria-controls="isArchives && menuIsOpen ? 'archive-menu' : undefined"
                :aria-label="isArchives ? (menuIsOpen ? 'Fermer le menu' : 'Menu') : undefined"
                @click="menuIsOpen = !menuIsOpen"
            ><span class="app-rm--sm">Menu</span>
                <img class="app-header__icon-menu__img"
                     v-if="menuIsOpen"
                     alt="open menu"
                     src="@/assets/icons/close_FILL0_wght400_GRAD0_opsz24.svg"
                />
                <img class="app-header__icon-menu__img"
                     v-else
                     alt="close menu"
                     src="@/assets/icons/icon-menu.svg"
                />
            </button>
        </div>
    </header>
</template>





<script lang="ts" setup>
import {isArchivePreviewPath} from "~/_utils/archivePreview"

const menuIsOpen = useMenuIsOpen()
const route = useRoute()
const isArchives = computed(() => isArchivePreviewPath(route.path))

const eyeCanvas = ref<HTMLCanvasElement | null>(null)
const eyeReady = ref(false)
let eyeDraw: ((angle: number, diagonal: number) => void) | null = null
let eyeRunning = false
let eyeDiagonal = -1
let eyeFrame = 0

function spinEye(event: PointerEvent) {
    const canvas = eyeCanvas.value
    if (!eyeDraw || !canvas || eyeRunning) return
    if (event.pointerType === "touch") return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    eyeRunning = true
    eyeDiagonal *= -1
    const diagonal = eyeDiagonal
    const start = performance.now()
    cancelAnimationFrame(eyeFrame)
    const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 600)
        const eased = t * t * (3 - 2 * t)
        eyeDraw?.(2 * Math.PI * eased, diagonal)
        const squash = 0.075 * Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t)
        canvas.style.transform = `scale(${1 + squash}, ${1 - squash})`
        if (t < 1) eyeFrame = requestAnimationFrame(tick)
        else {
            canvas.style.transform = ""
            eyeRunning = false
        }
    }
    eyeFrame = requestAnimationFrame(tick)
}

async function prepareEye() {
    if (eyeDraw) return
    await nextTick()
    const canvas = eyeCanvas.value
    if (!canvas) return
    const emblem = new Image()
    emblem.src = new URL("../assets/icons/leCinematographe-icon.svg", import.meta.url).href
    try {
        await emblem.decode()
    } catch {
        return
    }
    const size = 128
    const radius = size / 2
    const texture = document.createElement("canvas")
    texture.width = texture.height = size
    const ink = texture.getContext("2d")
    const ctx = canvas.getContext("2d")
    if (!ink || !ctx) return
    canvas.width = canvas.height = size
    ink.fillStyle = "white"
    ink.fillRect(0, 0, size, size)
    ink.drawImage(emblem, 8, 8, size - 16, size - 16)
    const pixels = ink.getImageData(0, 0, size, size).data
    const frame = ctx.createImageData(size, size)
    const surface: [number, number, number, number, number][] = []
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const nx = (x + 0.5 - radius) / radius
            const ny = (y + 0.5 - radius) / radius
            const z2 = 1 - nx * nx - ny * ny
            if (z2 <= 0) continue
            const nz = Math.sqrt(z2)
            const light = Math.max(0, -0.38 * nx - 0.52 * ny + 0.76 * nz)
            surface.push([4 * (y * size + x), nx, ny, nz, 0.69 + 0.31 * light])
        }
    }
    eyeDraw = (angle, diagonal) => {
        const c = Math.cos(angle)
        const s = Math.sin(angle)
        const k = Math.SQRT1_2
        for (const [i, x, y, z, light] of surface) {
            const ax = diagonal * k
            const dot = ax * x + k * y
            const u = c * x - s * k * z + (1 - c) * dot * ax
            const v = c * y + s * ax * z + (1 - c) * dot * k
            const front = c * z - s * (ax * y - k * x)
            const tx = Math.min(size - 1, Math.max(0, Math.floor((1 + u) * radius)))
            const ty = Math.min(size - 1, Math.max(0, Math.floor((1 + v) * radius)))
            const tone = (front > 0 ? pixels[4 * (ty * size + tx)] : 255) * light
            frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = tone
            frame.data[i + 3] = 255
        }
        ctx.putImageData(frame, 0, 0)
    }
    eyeDraw(0, 1)
    eyeReady.value = true
}

watch(isArchives, value => {
    if (value) prepareEye()
})

onMounted(() => {
    if (isArchives.value) prepareEye()
})

onBeforeUnmount(() => cancelAnimationFrame(eyeFrame))
</script>





<style lang="scss" scoped >
@use "@/assets/style/scss-params";

.v-app-header {
    border-radius: var(--lc-header-radius);
    height: var(--lc-header-height);
    color: white;
    background: rgba(40, 40, 40, 0.2);
    box-shadow: 0 4px 50px rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(11.1px);
    -webkit-backdrop-filter: blur(11.1px);
    transition: all .5s ease;
    padding-left: .5rem;
    padding-right: .5rem;

    &.is-open {
        background: rgba(40, 40, 40, 0);
        border-color: rgba(255, 255, 255, 0);
        backdrop-filter: blur(0);
        -webkit-backdrop-filter: blur(0);
        box-shadow: 0 4px 30px rgba(0, 0, 0, 0);
    }

}

.v-app-header__logo-container {
    border: none;
}

.v-app-header__icon {
    display: block;
    height: 1rem;
}

.v-app-header__logo {
    display: block;
    height: 1rem;
    margin: 0 auto;

    @media (max-width: scss-params.$fp-breakpoint-sm) {
        height: .75rem;
    }
}

.app-header__icon-menu {
    border: none;
    background: transparent;
    display: flex;
    user-select: none;
    cursor: pointer;
}

.app-header__icon-menu__img {
    display: block;
    height: .65rem;
    width: .65rem;
    object-fit: contain;
}

.v-app-header.is-archives {
    position: relative;
    height: calc(2rem + (1 - var(--archive-progress, 0)) * 2.4rem);
    color: color-mix(in srgb, #171717 calc((1 - var(--archive-progress, 0)) * 100%), #fff);
    background: rgb(239 238 236 / calc(1 - var(--archive-progress, 0)));
    border-radius: 0;
    box-shadow: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
}

.v-app-header.is-archives .v-app-header__logo-container {
    width: calc(66% * (1 - var(--archive-progress, 0)) + 8.5rem * var(--archive-progress, 0));
    max-width: calc(100% - 5.2rem);
    gap: .3rem;
}

.v-app-header.is-archives .v-app-header__eye {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    z-index: 1;
    width: calc(1.15rem * var(--archive-progress, 0));
    height: calc(1.15rem * var(--archive-progress, 0));
    opacity: var(--archive-progress, 0);
    border: none;
    border-radius: 50%;
    overflow: hidden;
    background: radial-gradient(circle at 33% 24%, #fff 5%, #f3f3f2 42%, #c8c8c9 78%, #8e8e90 100%);
    box-shadow: inset -1px -2px 4px #0002;
}

.v-app-header.is-archives .v-app-header__eye canvas,
.v-app-header.is-archives .v-app-header__eye-fallback {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.v-app-header.is-archives .v-app-header__logos {
    position: relative;
    display: block;
    flex: 1;
    min-width: 0;
}

.v-app-header.is-archives .v-app-header__logo--dark,
.v-app-header.is-archives .v-app-header__logo--light {
    display: block;
    width: 100%;
    height: auto;
    margin: 0;
}

.v-app-header.is-archives .v-app-header__logo--light {
    position: absolute;
    inset: 0;
    opacity: var(--archive-progress, 0);
}

.v-app-header.is-archives .v-app-header__logo--dark {
    opacity: calc(1 - var(--archive-progress, 0));
}

.v-app-header.is-archives .app-header__icon-menu {
    gap: 0.45rem;
    background: transparent;
    color: color-mix(in srgb, #171717 calc((1 - var(--archive-progress, 0)) * 100%), #fff);
    padding: 0;
}

.v-app-header.is-archives .app-header__icon-menu span {
    position: relative;
    top: 2px;
}

.v-app-header.is-archives .app-header__icon-menu__img {
    filter: invert(calc(1 - var(--archive-progress, 0)));
}

.v-app-header.is-archives.is-open {
    background: transparent;
    pointer-events: none;
}

.v-app-header.is-archives.is-open .v-app-header__logo-container,
.v-app-header.is-archives.is-open .v-app-header__eye,
.v-app-header.is-archives.is-open .app-header__icon-menu {
    pointer-events: auto;
}

.v-app-header.is-archives.is-open .v-app-header__logo-container {
    position: relative;
    z-index: 1;
    align-self: stretch;
    width: auto;
    max-width: none;
    margin-left: 0;
    padding: 0 .6rem;
    background: rgb(239 238 236 / calc(1 - var(--archive-progress, 0)));
}

.v-app-header.is-archives.is-open .v-app-header__logos {
    flex: none;
    width: auto;
}

.v-app-header.is-archives.is-open .v-app-header__logo--dark,
.v-app-header.is-archives.is-open .v-app-header__logo--light {
    width: auto;
    height: 1rem;
}

.v-app-header.is-archives.is-open .app-header__icon-menu {
    position: relative;
    z-index: 2;
    margin-right: .85rem;
    color: #171717;
}

.v-app-header.is-archives.is-open .app-header__icon-menu__img {
    filter: invert(1);
}

@media (max-width: scss-params.$fp-breakpoint-sm) {
    .v-app-header.is-archives.is-open .v-app-header__logo--dark,
    .v-app-header.is-archives.is-open .v-app-header__logo--light {
        height: .75rem;
    }

    .v-app-header.is-archives.is-open .app-header__icon-menu {
        margin-right: .35rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .v-app-header.is-archives,
    .v-app-header.is-archives .v-app-header__logo-container {
        transition: none;
    }
}
</style>
