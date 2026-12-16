import { useEffect, useRef } from 'react'
import { bake, CAMERA_SWAY, draw, fitView, phaseLabel, type ExerciseId } from './mannequin'

/** Hologramme du mannequin qui exécute l'exercice en boucle, avec la phase en cours. */
export function Hologram({
  exercise,
  active,
  width,
  height,
}: {
  exercise: ExerciseId
  active: boolean
  width: number
  height: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const label = labelRef.current
    if (!canvas || !label) return
    // Canvas en mémoire vive : pour ce petit dessin vectoriel, plus régulier que le GPU logiciel.
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const baked = bake(exercise)
    const view = fitView(baked, width, height)
    const start = performance.now()
    let raf = 0
    let last = ''
    let lastFrozen: string | undefined

    // « Moins de mouvement » : quatre poses fixes qui se succèdent, sans glissement ni balancement.
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

    const frame = (now: number) => {
      const elapsed = (now - start) / 1000
      const t = reduced ? 0 : elapsed
      // `data-freeze` (posé par les scripts de vérification) fige une phase précise.
      const frozen = canvas.dataset.freeze ?? (reduced ? String((Math.floor(elapsed / 1.8) % 4) / 4) : undefined)
      if (frozen && frozen === lastFrozen) {
        if (active) raf = requestAnimationFrame(frame)
        return
      }
      lastFrozen = frozen
      const phase = frozen ? parseFloat(frozen) : (t / baked.period) % 1
      const yaw = baked.camera.yaw + CAMERA_SWAY * Math.sin((t * Math.PI * 2) / 9)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      draw(ctx, baked, view, phase, yaw, t)
      canvas.dataset.phase = phase.toFixed(3)
      const text = phaseLabel(baked, phase).toUpperCase()
      if (text !== last) {
        label.textContent = text
        last = text
      }
      if (active) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [exercise, active, width, height])

  return (
    <div className="ev-holo" style={{ width }}>
      <div className="ev-holo-beam" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="ev-holo-canvas"
        style={{ width, height }}
        role="img"
        aria-label="Mannequin en hologramme qui montre le mouvement"
      />
      <div ref={labelRef} className="ev-holo-phase" aria-hidden="true" />
    </div>
  )
}
