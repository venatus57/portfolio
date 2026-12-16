import type { ReactNode } from 'react'
import type { DemoFrameSpec, FrameKind, Size } from '../demos/types'
import './device-frame.css'

/** Épaisseur du cadre autour du contenu, en px logiques. */
const CHROME: Record<FrameKind, { top: number; side: number; bottom: number }> = {
  phone: { top: 10, side: 10, bottom: 10 },
  browser: { top: 44, side: 1, bottom: 1 },
  desktop: { top: 10, side: 10, bottom: 10 },
  window: { top: 38, side: 1, bottom: 1 },
}

export function frameContentSize(spec: DemoFrameSpec, compact: boolean): Size {
  return compact && spec.compactSize ? spec.compactSize : spec.size
}

export function frameOuterSize(kind: FrameKind, content: Size): Size {
  const c = CHROME[kind]
  return { w: content.w + c.side * 2, h: content.h + c.top + c.bottom }
}

interface DeviceFrameProps {
  spec: DemoFrameSpec
  compact: boolean
  /** Facteur de réduction appliqué au cadre entier (1 = taille réelle). */
  scale?: number
  children: ReactNode
}

export function DeviceFrame({ spec, compact, scale = 1, children }: DeviceFrameProps) {
  const content = frameContentSize(spec, compact)
  const outer = frameOuterSize(spec.kind, content)
  const tone = spec.tone ?? 'light'

  return (
    <div className="frame-box" style={{ width: outer.w * scale, height: outer.h * scale }}>
      <div
        className={`frame frame-${spec.kind} frame-tone-${tone}`}
        style={{ width: outer.w, height: outer.h, transform: `scale(${scale})` }}
      >
        {spec.kind === 'browser' && (
          <div className="frame-bar" aria-hidden="true">
            <span className="frame-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="frame-url">{spec.label}</span>
          </div>
        )}
        {spec.kind === 'window' && (
          <div className="frame-titlebar" aria-hidden="true">
            <span className="frame-title">{spec.label}</span>
            <span className="frame-winbtns">
              <svg viewBox="0 0 10 10"><path d="M1 5h8" /></svg>
              <svg viewBox="0 0 10 10"><rect x="1.5" y="1.5" width="7" height="7" /></svg>
              <svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg>
            </span>
          </div>
        )}
        <div
          className="frame-screen"
          data-demo-root
          style={{ width: content.w, height: content.h }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
