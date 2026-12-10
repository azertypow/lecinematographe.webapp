#!/usr/bin/env bash
set -euo pipefail

: "${INFOMANIAK_HOST:?Variable manquante: INFOMANIAK_HOST}"
: "${INFOMANIAK_USER:?Variable manquante: INFOMANIAK_USER}"

INFOMANIAK_PORT="${INFOMANIAK_PORT:-22}"
REMOTE_PATH="sites/sondage.lecinematographe.ch"
PUBLIC_PATH="sites/lecinematographe.ch"
MODE="${1:-deploy}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if ! command -v rsync >/dev/null 2>&1; then
  echo "Erreur: rsync est requis."
  exit 1
fi

if [ "${REMOTE_PATH}" = "${PUBLIC_PATH}" ] || [ "${REMOTE_PATH}" = "/sites/lecinematographe.ch" ]; then
  echo "Erreur: la borne ne doit pas remplacer le site public."
  exit 1
fi

echo "Cible imposée: ${INFOMANIAK_USER}@${INFOMANIAK_HOST}:${REMOTE_PATH}/"
echo "Le chemin du site public n'est pas utilisé, même s'il est présent dans l'environnement."

echo "1/3 - Génération de la borne"
cd "${ROOT}/sondage"
export NUXT_PUBLIC_API_BASE="https://cms.lecinematographe.ch"
npm run generate

if [ ! -f ".output/public/index.html" ]; then
  echo "Erreur: .output/public/index.html est introuvable."
  exit 1
fi

echo "2/3 - Test de connexion SSH"
if ! ssh -p "${INFOMANIAK_PORT}" "${INFOMANIAK_USER}@${INFOMANIAK_HOST}" "test -d '${REMOTE_PATH}'"; then
  echo "Erreur: connexion impossible, ou le dossier distant '${REMOTE_PATH}' est introuvable. Aucun fichier n'a été envoyé."
  exit 1
fi

if [ "${MODE}" = "--dry-run" ]; then
  RSYNC_FLAGS="-avzn --delete"
  STEP_LABEL="3/3 - Simulation rsync (dry-run)"
elif [ "${MODE}" = "--safe" ]; then
  RSYNC_FLAGS="-avz"
  STEP_LABEL="3/3 - Synchronisation vers Infomaniak (sans suppression)"
else
  RSYNC_FLAGS="-avz --delete"
  STEP_LABEL="3/3 - Synchronisation vers Infomaniak"
fi

if [ "${MODE}" != "--dry-run" ] && [ "${MODE}" != "--yes" ]; then
  printf "Confirmer le déploiement réel vers ${REMOTE_PATH} ? (yes/no): "
  read -r ANSWER
  if [ "${ANSWER}" != "yes" ]; then
    echo "Déploiement annulé."
    exit 0
  fi
fi

echo "${STEP_LABEL}"
rsync ${RSYNC_FLAGS} \
  -e "ssh -p ${INFOMANIAK_PORT}" \
  ".output/public/" \
  "${INFOMANIAK_USER}@${INFOMANIAK_HOST}:${REMOTE_PATH}/"

if [ "${MODE}" = "--dry-run" ]; then
  echo "Simulation terminée. Aucun fichier distant n'a été modifié."
elif [ "${MODE}" = "--safe" ]; then
  echo "Déploiement terminé (mode sans suppression)."
else
  echo "Déploiement terminé."
fi
