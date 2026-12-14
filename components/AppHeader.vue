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
        <div class="app-flex">
            <button class="app-header__icon-menu app-flex app-flex--gap_large app-flex--align_center"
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
const menuIsOpen = useMenuIsOpen()
const route = useRoute()
const isArchives = computed(() => route.path === "/archives")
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
    height: calc(2rem + (1 - var(--archive-progress, 0)) * 2.4rem);
    color: color-mix(in srgb, #171717 calc((1 - var(--archive-progress, 0)) * 100%), #fff);
    background: color-mix(in srgb, #efeeec calc((1 - var(--archive-progress, 0)) * 100%), rgba(40, 40, 40, 0.45));
    border-radius: calc(1rem * var(--archive-progress, 0));
}

.v-app-header.is-archives.is-open {
    background: transparent;
    color: white;
}

.v-app-header.is-archives .v-app-header__logo-container {
    width: calc(66% * (1 - var(--archive-progress, 0)) + 8.5rem * var(--archive-progress, 0));
    max-width: calc(100% - 5.2rem);
    gap: .3rem;
}

.v-app-header.is-archives .v-app-header__icon {
    width: calc(1rem * var(--archive-progress, 0));
    height: calc(1rem * var(--archive-progress, 0));
    opacity: var(--archive-progress, 0);
    overflow: hidden;
    flex: none;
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

.v-app-header.is-archives .app-header__icon-menu__img {
    filter: invert(calc(1 - var(--archive-progress, 0)));
}

.v-app-header.is-archives.is-open .app-header__icon-menu__img {
    filter: none;
}

@media (prefers-reduced-motion: reduce) {
    .v-app-header.is-archives,
    .v-app-header.is-archives .v-app-header__logo-container {
        transition: none;
    }
}
</style>
