/*
  Le portrait de Kylian. Le fichier se dépose dans src/assets/ sous le nom
  « portrait » (jpg, png, webp ou avif). Tant qu'il n'y est pas, son initiale
  tient la place : la page se construit dans les deux cas.
*/
const files = import.meta.glob<string>('../assets/portrait.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const PORTRAIT_URL: string | undefined = Object.values(files)[0]

export function Portrait({ className, alt }: { className: string; alt: string }) {
  if (!PORTRAIT_URL) {
    return (
      <span className={`${className} pf-portrait-empty`} aria-hidden="true">
        K
      </span>
    )
  }
  return <img className={className} src={PORTRAIT_URL} alt={alt} width={480} height={480} decoding="async" />
}
