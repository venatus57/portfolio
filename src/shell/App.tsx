import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import {
  AUDIENCES,
  AUDIENCE_ORDER,
  GITHUB_URL,
  audienceHref,
  type Audience,
} from '../content/audiences'
import { PROJECTS, PROJECT_BY_ID } from '../content/projects'
import { DEMO_FRAMES, isDemoId, type DemoId } from '../demos/types'
import { FittedDemo } from './FittedDemo'
import { AppIcon, GitHubMark } from './icons'
import './app.css'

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

  const open = useCallback((target: DemoId, scrollToTop = false) => {
    setAccent(null)
    setId(target)
    history.replaceState(null, '', `#${target}`)
    if (scrollToTop) window.scrollTo({ top: 0 })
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
        <div className="pf-id">
          <p className="pf-name">Kylian</p>
          <p className="pf-tagline">{content.tagline}</p>
        </div>

        <nav className="pf-dock" aria-label="Projets" ref={dock} onKeyDown={onDockKey}>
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

        <a className="pf-gh" href={GITHUB_URL}>
          <GitHubMark />
          <span>GitHub</span>
        </a>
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
              <button type="button" className="pf-next" onClick={() => open(next.id, true)}>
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
            <a className="pf-cta" href={GITHUB_URL}>
              <GitHubMark />
              {content.contact.button}
            </a>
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
