<template>
    <section class="v-app-film-details app-flex app-flex--justify_center"
        :style="{
            background: colorBG ? `rgb(${colorBG[0]}, ${colorBG[1]}, ${colorBG[2]})` : 'rgb(0, 0, 0)',
        }"
    >
        <div class="v-app-film-details__background-img"
             :style="{
                backgroundImage: `url(${ticketFilm.films[0].opaque.posters[0]?.url})`,
            }"
        ></div>
<!--        <h3 class="v-app-film-details__date">À partir du {{ new Date(ticketFilm.da_depart).toLocaleDateString('fr-FR', dateOptionsDayOnly) }}</h3>-->
        <h1 class="v-app-film-details__title">{{ticketFilm.films[0].title.original}}</h1>
        <h5 class="v-app-film-details__subtitle">
          <template v-for="(director, key) of ticketFilm.films[0].opaque.people.filter(value => value.activity === 'director')">
            <template v-if="key > 0">, </template>
            {{director.firstname}} {{director.lastname}}
          </template>
        </h5>
        <div class="v-app-film-details__cover"
             :class="{
                'v-app-film-details__cover--without-fil-cover': !coverImage,
             }"

        >

            <div
                v-if="youtubeLink"
                @click="usePlayerLink().value = youtubeLink.url"
            >
                <img class="v-app-film-details__cover__icon-player"
                     alt="lancer le player pour visualiser la bande annonce du film"
                     src="@/assets/icons/play_circle_FILL0_wght400_GRAD0_opsz24.svg"
                     role="button"
                />
            </div>

            <div
                v-if="vimeoLink"
                @click="usePlayerLink().value = vimeoLink.url"
            >
                <img class="v-app-film-details__cover__icon-player"
                     alt="lancer le player pour visualiser la bande annonce du film"
                     src="@/assets/icons/play_circle_FILL0_wght400_GRAD0_opsz24.svg"
                     role="button"
                />
            </div>

            <img alt="image de couverture pour le film"
                 v-if="coverImage"
                 :src="coverImage"
                 @load="(e) => setGradientColor(e.target)"
            />
        </div>
        <div class="v-app-film-details__details lc-font-inter"
             v-html="ticketFilm.films[0].opaque.description.fr"
        ></div>

        <div class="v-app-film-details__details"
             v-if="nextSeances?.length"
        >
          <div class="v-app-film-details__details__header app-flex app-flex--align_center app-flex--gap_regular app-flex--nowrap">
            <h3 class="lc-typo-with-dot">SÉANCES</h3>
          </div>
          <div class="v-app-film-details__details__info"
          >
            <template v-for="nextSeance of nextSeances"
            >
              <a class="v-app-film-details__details__info__item v-app-film-details__details__info__item--link"
                 v-if="nextSeance.opaque.booking_mode !== 'free' && nextSeance.opaque.booking_mode !== 'other'"
                 target="_blank"
                 :href="`https://lecinematographe.ticketack.com/screening/buy/${nextSeance._id}`"
              >
                <div>{{ new Date(nextSeance.start_at).toLocaleDateString('fr-FR', dateOptionsDayOnly) }}</div>
                <div>{{ formatDateFromDate( new Date(nextSeance.start_at)) }}</div>
                <div>
                  <img class="v-app-film-details__details__info__item__ticket"
                       alt="prendre un billet" src="../assets/icons/ticket.svg" />
                </div>
              </a>
              <div class="v-app-film-details__details__info__item v-app-film-details__details__info__item--link"
                   v-else
              >
                <div>{{ new Date(nextSeance.start_at).toLocaleDateString('fr-FR', dateOptionsDayOnly) }}</div>
                <div>{{ formatDateFromDate( new Date(nextSeance.start_at)) }}</div>
                <div>
                </div>
              </div>
            </template>
          </div>
        </div>

        <div class="v-app-film-details__details"
             v-if="showPastScreenings && pastScreenings.length"
        >
          <div class="v-app-film-details__details__header app-flex app-flex--align_center app-flex--gap_regular app-flex--nowrap">
            <h3 class="lc-typo-with-dot">PROJECTIONS PASSÉES</h3>
          </div>
          <div class="v-app-film-details__details__info">
            <div
                class="v-app-film-details__details__info__item"
                v-for="pastSeance in pastScreenings"
                :key="pastSeance.id"
            >
              <div>{{ new Date(pastSeance.startAt).toLocaleDateString('fr-FR', dateOptionsDayOnly) }}</div>
              <div>{{ formatDateFromDate(new Date(pastSeance.startAt)) }}</div>
            </div>
          </div>
        </div>

        <div class="v-app-film-details__details"
        >
            <div class="v-app-film-details__details__header app-flex app-flex--nowrap">
                <h3 class="lc-typo-with-dot">{{ticketFilm.films[0].title.original}}</h3>
            </div>
            <div class="v-app-film-details__details__info">
                <div class="v-app-film-details__details__info__item">
                    <div>date</div>
                    <div>{{ticketFilm.films[0].opaque.year}}</div>
                </div>
                <div class="v-app-film-details__details__info__item">
                    <div>pays</div>
                    <div>
                      <template v-for="(country,number) of ticketFilm.films[0].opaque.countries"
                      ><template v-if="number > 0">, </template>{{getCountryName(country).value}}</template>
                    </div>
                </div>
                <div class="v-app-film-details__details__info__item">
                    <div>titre original</div>
                    <div>{{ticketFilm.films[0].title.original}}</div>
                </div>
                <template v-for="(peoplesByActivity, activityName) of groupeAPIPeoplesByActivity(translateActivities(ticketFilm.films[0].opaque.people))">
                    <div class="v-app-film-details__details__info__item">
                        <div>{{activityName}}</div>
                        <div>
                          <template v-for="(people, key) of peoplesByActivity">
                            <template v-if="key > 0">, </template>
                            {{people.firstname}} {{people.lastname}}
                          </template>
                        </div>
                    </div>
                </template>
                <div class="v-app-film-details__details__info__item" v-if="ticketFilm.films[0].opaque.duration">
                    <div>durée</div>
                    <div>{{ticketFilm.films[0].opaque.duration}} minutes</div>
                </div>
                <div class="v-app-film-details__details__info__item" v-if="ticketFilm.films[0].opaque.l_min_age">
                    <div>âge légal</div>
                    <div>{{ticketFilm.films[0].opaque.l_min_age}} ans</div>
                </div>
                <div class="v-app-film-details__details__info__item" v-if="ticketFilm.films[0].opaque.s_min_age">
                    <div>âge suggéré</div>
                    <div>{{ticketFilm.films[0].opaque.s_min_age}} ans</div>
                </div>
                <div class="v-app-film-details__details__info__item" v-if="ticketFilm.films[0].opaque.distributor.name">
                    <div>distributeur</div>
                    <div>{{ticketFilm.films[0].opaque.distributor.name}}</div>
                </div>
                <div class="v-app-film-details__details__info__item" v-if="ticketFilm.films[0].opaque.genre">
                    <div>genre</div>
                    <div>{{ticketFilm.films[0].opaque.genre}}</div>
                </div>
                <div class="v-app-film-details__details__info__item"
                     v-if="
                      ticketFilm.films[0].opaque.languages?.original
                      && Array.isArray(ticketFilm.films[0].opaque.languages.original)
                      && ticketFilm.films[0].opaque.languages.original.length
                     "
                >
                  <div>langue originale</div>
                  <div>
                    <div v-for="item of ticketFilm.films[0].opaque.languages.original">
                      {{getLanguageName(item).value}}
                    </div>
                  </div>
                </div>
                <div class="v-app-film-details__details__info__item"
                     v-if="
                      ticketFilm.films[0].opaque.languages?.audio
                      && Array.isArray(ticketFilm.films[0].opaque.languages.audio)
                      && ticketFilm.films[0].opaque.languages.audio.length
                     "
                >
                  <div>audio</div>
                  <div>
                    <div v-for="item of ticketFilm.films[0].opaque.languages.audio">
                      {{getLanguageName(item).value}}
                    </div>
                  </div>
                </div>
              <div class="v-app-film-details__details__info__item"
                   v-if="
                    ticketFilm.films[0].opaque.languages?.subtitles
                    && Array.isArray(ticketFilm.films[0].opaque.languages.subtitles)
                    && ticketFilm.films[0].opaque.languages.subtitles.length
                   "
              >
                <div>sous-titre</div>
                <div>
                  <div v-for="item of ticketFilm.films[0].opaque.languages.subtitles">
                    {{getLanguageName(item).value}}
                  </div>
                </div>
              </div>
            </div>
        </div>
    </section>
</template>





<script setup lang="ts">
import {type Ref, type UnwrapRef} from 'vue'
import {average} from "color.js";
import {formatDateFromDate} from "~/_utils/dateFormatHelper";
import {usePlayerLink} from "~/composables/states";
import type {ApiTicketack_screening} from "~/_utils/apiTicketack";
import {proxyUrl} from "~/_utils/proxyUrl";
import {apiGetSeancesOfFilm} from "~/_utils/ticketackFetch";
import {translateActivities} from "~/_utils/translateArray";
import {groupeAPIPeoplesByActivity} from "~/_utils/groupeAPIPeoplesByActivity";
import {getCountryName} from "~/_utils/getCountryName";
import {getLanguageName} from "~/_utils/getLanguageName";

const props = defineProps<{
    ticketFilm: ApiTicketack_screening
    showPastScreenings?: boolean
}>()

const {films: archiveFilms, load: loadArchive} = useArchiveCatalog()

const pastScreenings = computed(() => {
    if (!props.showPastScreenings) return []
    const filmId = props.ticketFilm.films?.[0]?._id
    if (!filmId) return []
    return archiveFilms.value?.find(film => film.id === filmId)?.screenings || []
})

const nextSeances: Ref<UnwrapRef<null | ApiTicketack_screening[]>> = ref(null)

const dateOptionsDay: Intl.DateTimeFormatOptions = {
    weekday: 'long', // Jour de la semaine au format long (ex: "lundi")
    day: 'numeric', // Jour du mois au format numérique (ex: 13)
    month: 'long', // Mois au format long (ex: "janvier")
    hour: 'numeric', // Heure au format numérique (ex: 20)
    minute: 'numeric', // Minute au format numérique (ex: 30)
    hour12: false // Format de l'heure en 24 heures (ex: 20h30)
}

const dateOptionsDayOnly: Intl.DateTimeFormatOptions = {
    weekday: 'long', // Jour de la semaine au format long (ex: "lundi")
    day: 'numeric', // Jour du mois au format numérique (ex: 13)
    month: 'long', // Mois au format long (ex: "janvier")
}

const coverImage = computed(() => {
    return props.ticketFilm.films[0].opaque.posters.find(value => value.type === 'banner')?.url || props.ticketFilm.films[0]?.opaque.posters[0]?.url || null
})

const youtubeLink = computed(() => props.ticketFilm.films[0]?.opaque.trailers.find(thrailer => {
    return thrailer.url.match('youtube.')
}))

const vimeoLink = computed(() => props.ticketFilm.films[0]?.opaque.trailers.find(thrailer => {
    return thrailer.url.match('vimeo.')
}))

onMounted(async () => {
    nextSeances.value = (await apiGetSeancesOfFilm(props.ticketFilm.films[0]._id))
    if (props.showPastScreenings) loadArchive()
})

const colorBG: Ref<UnwrapRef<number[] | null>> = ref(null)

async function setGradientColor(targetElement: EventTarget | null) {

    if( !(targetElement instanceof HTMLImageElement)) return

    const url = proxyUrl(targetElement.src)

    colorBG.value = (await average(url, {format: 'array'}) as [])
}


</script>





<style lang="scss" scoped >
@use "@/assets/style/scss-params";
@use "@/assets/style/typography";

.v-app-film-details {
    position: relative;
    background: black;
    border-radius: var(--lc-radius);
    padding: 4em .5em 4em;
    transform: translate3d(0, 0, 0);
    overflow: hidden;
    box-sizing: border-box;
    max-width: 1700px;
  margin-left: auto;
  margin-right: auto;
}

.v-app-film-details__background-img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    opacity: .5;
    mix-blend-mode: multiply;
    filter: blur(50px);
    background-repeat: no-repeat;
    background-size: cover;
    //background-image: url(../assets/background.jpeg);
}

.v-app-film-details__cover {
    position: relative;

    img {
        display: block;
        width: 100%;
        border-radius: var(--lc-radius);
    }
}
.v-app-film-details__cover__icon-player {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 25%;
    height: 25%;
    transition: transform .5s ease-in-out;
    cursor: pointer;
    -webkit-user-drag: none;


    &:hover {
        transform: translate(-50%, -50%) scale(1.15);
    }
}

.v-app-film-details__date {
    position: absolute;
    top: var(--app-flex--gap_half);
    left: var(--app-flex--gap_half);
    margin: 0;
}

.v-app-film-details__title {
    margin: 0;
    width: min(100%, var(--lc-max-width--reg));
    font-size: 1.75rem;
    line-height: 1em;
    word-wrap: break-word;

    @media (width < 1000px) {
        font-size: 1.2rem;
    }

    @media (width < 500px) {
        font-size: .8rem;
    }
}

.v-app-film-details__subtitle {
    margin: 0 0 .5rem;
    width: min(100%, var(--lc-max-width--reg));
}
.v-app-film-details__details {
    @extend .app-font-p;
    margin: 0;
    width: min(100%, var(--lc-max-width--sm));
}

.v-app-film-details__details__header {
    margin-top: 2rem;
    text-transform: uppercase;
}


.v-app-film-details__details__info {
    padding-left: 2rem;
    padding-top: .5rem;
    box-sizing: border-box;

    @media (max-width: scss-params.$fp-breakpoint-sm) {
        padding-left: 0;
    }
}

.v-app-film-details__details__info__item {
    display: grid;
    grid-template-columns: 1.5fr 2fr;
    cursor: pointer;
    position: relative;
    padding-top: .25rem;
    padding-bottom: .25rem;

    > *:first-child:first-letter {
      text-transform: uppercase;
    }

    @media (max-width: scss-params.$fp-breakpoint-sm) {
        grid-template-columns: 1fr;
        line-height: 1.15em;
        margin-bottom: .5rem;
    }

    &.v-app-film-details__details__info__item--link {
        color: inherit;
        border-bottom: none;
    }
}
div.v-app-film-details__details__info__item {
  cursor: auto;
}

.v-app-film-details__cover {
  display: block;
  width: min(100%, var(--lc-max-width--sm));

  &.v-app-film-details__cover--without-fil-cover {
    height: 10rem;
  }
}

.v-app-film-details__details__info__item__ticket {
    display: block;
    position: absolute;
    top: 0;
    right: 0;
    height: 1rem;
    transition: transform cubic-bezier(.666, 0, .333, 1) 2s;
    transform: rotate(0) scale(1);

    .v-app-film-details__details__info__item:hover &{
        transform: rotate3d(1, 0, 1, 45deg) scale(1.25);
        transition: transform cubic-bezier(0, .33, 1, 1) 5s;
    }
}
</style>

<style>
.v-app-film-details__details {
    pre {
        all: unset;
        font-style: oblique;
        padding-left: .5rem;
        border-left: solid 1px;
        display: block;

        + p {
            margin-top: 0;
            font-size: .5rem;
        }
    }
}
</style>
