export function useInfosBorne() {
  const html = useState('infos-borne-html', () => '')

  function definir(valeur: string) {
    html.value = valeur
  }

  return { html, definir }
}
