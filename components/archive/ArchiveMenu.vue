<template>
    <Transition name="archive-menu">
        <nav
            v-if="menuIsOpen"
            id="archive-menu"
            ref="panel"
            class="archive-menu"
            aria-label="Menu"
        >
            <div class="archive-menu__groups">
                <ul class="archive-menu__primary">
                    <li v-for="item in primary" :key="item.label">
                        <nuxt-link
                            v-if="item.href"
                            :href="item.href"
                            :aria-current="route.path === item.href ? 'page' : undefined"
                            @click="menuIsOpen = false"
                        >{{ item.label }}</nuxt-link>
                        <span v-else>{{ item.label }}</span>
                    </li>
                </ul>
                <ul class="archive-menu__secondary">
                    <li v-for="label in secondary" :key="label">
                        <span>{{ label }}</span>
                    </li>
                </ul>
            </div>
            <div class="archive-menu__social">
                <a
                    v-for="network in socials"
                    :key="network.label"
                    :href="network.href"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="network.label"
                    @click="menuIsOpen = false"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="currentColor" :d="network.icon"/>
                    </svg>
                </a>
            </div>
        </nav>
    </Transition>
</template>

<script setup lang="ts">
type MenuEntry = {
    label: string
    href?: string
}

const primary: MenuEntry[] = [
    {label: "À l'affiche", href: "/"},
    {label: "Archives", href: "/archive-developpement"},
    {label: "Le Cinématographe"},
]

const secondary = [
    "Nous trouver",
    "Tarifs",
    "Accessibilité",
    "Nous soutenir",
]

const socials = [
    {
        label: "Facebook",
        href: "https://www.facebook.com/p/Le-Cin%C3%A9matographe-61553702139294/",
        icon: "M14.2 8.4V6.9c0-.6.4-.9 1-.9H16.6V3.6h-1.8C12.4 3.6 11.2 4.8 11.2 6.7v1.7H9.4v2.5h1.8V20.4h3V10.9h2l.3-2.5h-2.3z",
    },
    {
        label: "Instagram",
        href: "https://www.instagram.com/lecinematographe_lausanne/",
        icon: "M8.2 3.5h7.6c2.6 0 4.7 2.1 4.7 4.7v7.6c0 2.6-2.1 4.7-4.7 4.7H8.2c-2.6 0-4.7-2.1-4.7-4.7V8.2c0-2.6 2.1-4.7 4.7-4.7zm7.6 1.6H8.2c-1.7 0-3.1 1.4-3.1 3.1v7.6c0 1.7 1.4 3.1 3.1 3.1h7.6c1.7 0 3.1-1.4 3.1-3.1V8.2c0-1.7-1.4-3.1-3.1-3.1zM12 8.1a3.9 3.9 0 1 1 0 7.8 3.9 3.9 0 0 1 0-7.8zm0 1.6a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6zM17.2 7.6a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8z",
    },
]

const menuIsOpen = useMenuIsOpen()
const route = useRoute()
const panel = ref<HTMLElement | null>(null)

function onPointerDown(event: PointerEvent) {
    const target = event.target
    if (!(target instanceof Node)) return
    if (panel.value?.contains(target)) return
    if (target instanceof Element && target.closest(".app-header__icon-menu")) return
    menuIsOpen.value = false
}

function onKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape") return
    menuIsOpen.value = false
    nextTick(() => {
        document.querySelector<HTMLButtonElement>(".v-app-header.is-archives .app-header__icon-menu")?.focus({preventScroll: true})
    })
}

watch(menuIsOpen, open => {
    if (open) {
        document.addEventListener("pointerdown", onPointerDown, true)
        document.addEventListener("keydown", onKeydown)
        nextTick(() => {
            const trigger = document.querySelector(".v-app-header.is-archives .app-header__icon-menu")
            if (document.activeElement === trigger) {
                panel.value?.querySelector<HTMLElement>("a")?.focus({preventScroll: true})
            }
        })
        return
    }
    document.removeEventListener("pointerdown", onPointerDown, true)
    document.removeEventListener("keydown", onKeydown)
})

onBeforeUnmount(() => {
    document.removeEventListener("pointerdown", onPointerDown, true)
    document.removeEventListener("keydown", onKeydown)
})
</script>

<style lang="scss" scoped>
@use "@/assets/style/scss-params";

.archive-menu {
    position: fixed;
    z-index: 900;
    top: 12px;
    right: 16px;
    width: max-content;
    max-width: min(760px, calc(100vw - 32px));
    max-height: calc(100dvh - 24px);
    overflow: auto;
    overscroll-behavior: contain;
    box-sizing: border-box;
    padding: calc((2rem + (1 - var(--archive-progress, 0)) * 2.4rem) / 2 + 36px) 12vw 52px 52px;
    border-radius: var(--lc-header-radius);
    border: 1.5px solid #171717;
    background: rgb(239, 238, 236);
    color: #171717;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.16);
    font-family: "DIN Dong", Arial, sans-serif;
    transform-origin: top right;
}

.archive-menu__groups {
    display: flex;
    flex-direction: column;
    gap: 32px;
}

.archive-menu__primary,
.archive-menu__secondary {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
}

.archive-menu__primary {
    gap: 18px;
}

.archive-menu__secondary {
    gap: 14px;
}

.archive-menu__social {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 36px;
}

.archive-menu .archive-menu__social a {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: #171717;
    color: rgb(239, 238, 236);
    text-transform: none;
}

.archive-menu__social svg {
    display: block;
    width: 16px;
    height: 16px;
}

.archive-menu a,
.archive-menu span {
    display: block;
    color: inherit;
    text-decoration: none;
    text-transform: uppercase;
    border-bottom: none;
}

.archive-menu a::before,
.archive-menu a::after {
    content: none;
}

.archive-menu__primary a,
.archive-menu__primary span {
    font-size: 32px;
    line-height: 1.05;
    letter-spacing: 0.02em;
    white-space: nowrap;
}

.archive-menu__secondary span {
    font-size: 15px;
    line-height: 1.2;
    letter-spacing: 0.06em;
    white-space: nowrap;
}

.archive-menu a {
    cursor: pointer;
    transition: opacity .15s ease;
}

.archive-menu a:hover {
    opacity: 0.45;
}

.archive-menu a:focus-visible {
    outline: 2px solid #171717;
    outline-offset: 4px;
    opacity: 1;
}

.archive-menu-enter-active {
    transition: opacity .48s cubic-bezier(.16, 1, .3, 1), transform .48s cubic-bezier(.16, 1, .3, 1);
}

.archive-menu-leave-active {
    transition: opacity .32s cubic-bezier(.4, 0, .2, 1), transform .32s cubic-bezier(.4, 0, .2, 1);
}

.archive-menu-enter-from,
.archive-menu-leave-to {
    opacity: 0;
    transform: translateY(-12px) scale(.97);
}

@media (max-width: scss-params.$fp-breakpoint-sm) {
    .archive-menu {
        top: 10px;
        right: 10px;
        padding: calc((2rem + (1 - var(--archive-progress, 0)) * 2.4rem) / 2 + 28px) 12vw 36px 28px;
        max-width: calc(100vw - 20px);
    }

    .archive-menu__groups {
        gap: 28px;
    }

    .archive-menu__primary {
        gap: 14px;
    }

    .archive-menu__secondary {
        gap: 12px;
    }

    .archive-menu__social {
        margin-top: 32px;
    }

    .archive-menu__primary a,
    .archive-menu__primary span {
        font-size: clamp(21px, 6.6vw, 26px);
        white-space: nowrap;
    }

    .archive-menu__secondary span {
        font-size: 14px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .archive-menu a,
    .archive-menu-enter-active,
    .archive-menu-leave-active {
        transition: none;
    }

    .archive-menu-enter-from,
    .archive-menu-leave-to {
        transform: none;
    }
}
</style>
