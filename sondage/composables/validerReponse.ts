import type { QuestionSondage } from './useCatalogue'
import type { ValeurReponse } from './useBrouillon'

export function reponseVide(valeur: ValeurReponse | undefined) {
  if (valeur === undefined) {
    return true
  }

  if (typeof valeur === 'string') {
    return valeur.trim() === ''
  }

  return Array.isArray(valeur) && valeur.length === 0
}

export function messageReponse(question: QuestionSondage, valeur: ValeurReponse | undefined) {
  if (reponseVide(valeur)) {
    return question.obligatoire ? 'Cette réponse est obligatoire.' : null
  }

  if (typeof valeur === 'string' && valeur.includes('\0')) {
    return 'Cette réponse contient un caractère invalide.'
  }

  if (question.type === 'texte-court' && typeof valeur === 'string') {
    if (valeur.includes('\n')) {
      return 'Cette réponse tient sur une seule ligne.'
    }

    if (valeur.trim().length > 200) {
      return 'Cette réponse est trop longue.'
    }
  }

  if (question.type === 'texte-long' && typeof valeur === 'string' && valeur.trim().length > 4000) {
    return 'Cette réponse est trop longue.'
  }

  if (question.type === 'email' && typeof valeur === 'string') {
    const email = valeur.trim()

    if (email.length > 254 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) === false) {
      return 'Cette adresse e-mail n’est pas valide.'
    }
  }

  if (question.type === 'echelle' && (typeof valeur !== 'number' || valeur < 1 || valeur > 5 || Number.isInteger(valeur) === false)) {
    return 'Choisissez une note de 1 à 5.'
  }

  return null
}
