// Banc d'essai : affiche une seule démo, à taille réelle, pour la mettre au point.
// http://localhost:5180/dev.html?demo=vetements        (ajouter &compact=1 pour le format étroit)
import { StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { DEMOS } from './demos/registry'
import { DEMO_FRAMES, DEMO_IDS, isDemoId } from './demos/types'
import { DeviceFrame, frameContentSize } from './shell/DeviceFrame'

function Ready() {
  useEffect(() => {
    document.documentElement.setAttribute('data-demo-ready', '')
  }, [])
  return null
}

function Bench() {
  const params = new URLSearchParams(location.search)
  const id = params.get('demo')
  const compact = params.get('compact') === '1'
  const [accent, setAccent] = useState<string | null>(null)

  if (!isDemoId(id)) {
    return (
      <ul>
        {DEMO_IDS.map((d) => (
          <li key={d}>
            <a href={`?demo=${d}`}>{d}</a> · <a href={`?demo=${d}&compact=1`}>étroit</a>
          </li>
        ))}
      </ul>
    )
  }

  const spec = DEMO_FRAMES[id]
  const size = frameContentSize(spec, compact)
  const Demo = DEMOS[id]

  return (
    <div style={{ padding: 24, minHeight: '100vh', background: accent ?? '#8a8f98' }}>
      <DeviceFrame spec={spec} compact={compact}>
        <Suspense fallback={null}>
          <Demo width={size.w} height={size.h} compact={compact} active setAccent={setAccent} />
          <Ready />
        </Suspense>
      </DeviceFrame>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Bench />
  </StrictMode>,
)
