import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import {
  AUDIENCES,
  AUDIENCE_ORDER,
  NETWORKS,
  audienceHref,
  type Audience,
  type Network,
} from '../content/audiences'
import { PROJECTS, PROJECT_BY_ID } from '../content/projects'
import { DEMO_FRAMES, isDemoId, type DemoId } from '../demos/types'
import { FittedDemo } from './FittedDemo'
import { AppIcon, GitHubMark, LinkedInMark } from './icons'
import { Portrait } from './Portrait'
import './app.css'

const NETWORK_ORDER: Network[] = ['github', 'linkedin']

function NetworkMark({ network }: { network: Network }) {
  return network === 'github' ? <GitHubMark /> : <LinkedInMark />
}

function projectFromHash(): DemoId {
  const id = location.hash.slice(1)
  return isDemoId(id) ? id : PROJECTS[0].id
}

export function App({ audience }: { audience: Audience }) {
  const [id, setId] = useState<DemoId>(projectFromHash)
  const [accent, setAccent] = useState<string | null>(null)
  const dock = useRef<HTMLElement>(null)

  const project = PROJECT_BY_ID[id]
  const content = AUDIENCES[audience]
  const index = PROJECTS.findIndex((p) => p.id === id)
  const next = PROJECTS[(index + 1) % PROJECTS.length]
  const layout = DEMO_FRAMES[id].kind === 'phone' ? 'phone' : 'wide'

  // Ouvrir un projet amène ses icônes en haut de la fenêtre : la démo tient alors entière à l'écran.
  const open = useCallback((target: DemoId, glide = true) => {
    setAccent(null)
    setId(target)
    history.replaceState(null, '', `#${target}`)
    const bar = dock.current
    if (!bar || Math.abs(bar.getBoundingClientRect().top) < 4) return
    const calm = !glide || matchMedia('(prefers-reduced-motion: reduce)').matches
    bar.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  }, [])

  useEffect(() => {
    const onHash = () => {
      setAccent(null)
      setId(projectFromHash())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // La page n'a pas de couleur à elle : elle prend celle du projet affiché.
  const { bg, ink, dim, line, glow } = project.ambient
  useEffect(() => {
    document.body.style.backgroundColor = bg
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  }, [bg])

  const onDockKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const step = event.key === 'ArrowRight' ? 1 : -1
    const target = PROJECTS[(index + step + PROJECTS.length) % PROJECTS.length]
    open(target.id)
    dock.current?.querySelector<HTMLButtonElement>(`[data-project="${target.id}"]`)?.focus()
  }

  const contactOrder: Network[] = [content.contact.first, ...NETWORK_ORDER.filter((n) => n !== content.contact.first)]

  const style = {
    '--bg': bg,
    '--ink': ink,
    '--dim': dim,
    '--line': line,
    '--glow': accent ?? glow ?? 'transparent',
  } as CSSProperties

  return (
    <div className="pf-page" style={style}>
      <header className="pf-top">
        <Portrait className="pf-me-photo" alt="Portrait de Kylian" />
        <p className="pf-name">Kylian</p>
        <p className="pf-tagline">{content.tagline}</p>
        <div className="pf-me-text">
          {content.about.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>

        <div className="pf-links">
          {NETWORK_ORDER.map((network) => (
            <a className="pf-gh" href={NETWORKS[network].url} key={network}>
              <NetworkMark network={network} />
              <span>{NETWORKS[network].name}</span>
            </a>
          ))}
        </div>

        <nav className="pf-dock" aria-label="Projets" ref={dock} data-fit-top onKeyDown={onDockKey}>
          {PROJECTS.map((p) => (
            <button
              key={p.id}
              type="button"
              data-project={p.id}
              aria-current={p.id === id ? 'true' : undefined}
              onClick={() => open(p.id)}
            >
              <AppIcon id={p.id} />
              <span>{p.name}</span>
            </button>
          ))}
        </nav>
      </header>

      <main>
        <section className="pf-stage" data-layout={layout} aria-label={project.name}>
          <div className="pf-lead">
            <h1 className="pf-title">{project.name}</h1>
            <p className="pf-pitch">{project.pitch}</p>
          </div>

          <FittedDemo key={id} id={id} setAccent={setAccent} />

          <div className="pf-more">
            <div className="pf-block">
              <h2>À essayer dans la démo</h2>
              <ul className="pf-try">
                {project.tryIt.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="pf-block">
              <h2>{project.angle[audience].title}</h2>
              <ul className="pf-points">
                {project.angle[audience].points.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="pf-block">
              <dl className="pf-facts">
                {project.facts.map((fact) => (
                  <div key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
              {project.link && (
                <a className="pf-link" href={project.link.href}>
                  {project.link.label}
                </a>
              )}
              <p className="pf-note">{project.demoNote}</p>
              <button type="button" className="pf-next" onClick={() => open(next.id, false)}>
                Projet suivant : {next.name}
              </button>
            </div>
          </div>
        </section>

        <section className="pf-about">
          {content.sections.map((section) => (
            <div className="pf-about-block" key={section.title}>
              <h2>{section.title}</h2>
              {section.paragraphs?.map((text) => <p key={text}>{text}</p>)}
              {section.items && (
                <dl className="pf-items">
                  {section.items.map((item) => (
                    <div key={item.term}>
                      <dt>{item.term}</dt>
                      <dd>{item.detail}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ))}
          <div className="pf-about-block">
            <h2>{content.contact.title}</h2>
            <p>{content.contact.text}</p>
            <div className="pf-cta-row">
              {contactOrder.map((network, i) => (
                <a className={i === 0 ? 'pf-cta' : 'pf-cta pf-cta-quiet'} href={NETWORKS[network].url} key={network}>
                  <NetworkMark network={network} />
                  {NETWORKS[network].button}
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="pf-foot">
        <p>
          Cette page existe en trois versions :{' '}
          {AUDIENCE_ORDER.map((key, i) => (
            <span key={key}>
              {i > 0 && ', '}
              {key === audience ? (
                <strong>{AUDIENCES[key].label.toLowerCase()}</strong>
              ) : (
                <a href={audienceHref(audience, key) + location.hash}>{AUDIENCES[key].label.toLowerCase()}</a>
              )}
            </span>
          ))}
          .
        </p>
        <p>Les données affichées dans les démos sont inventées.</p>
      </footer>
    </div>
  )
}
