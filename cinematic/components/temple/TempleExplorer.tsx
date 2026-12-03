'use client';

import dynamic from 'next/dynamic';
import { Component, useEffect, useState, type ReactNode } from 'react';
import manifest from '@/lib/mandala-model.json';
import './temple.css';

const TempleScene = dynamic(() => import('./TempleScene'), { ssr: false });
export type Mood = 'sunset' | 'daylight' | 'moonlight';
export type View = 'perspective' | 'front' | 'plan';

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <div className="temple-error" role="alert"><h2>The scene couldn’t open.</h2><p>This study needs WebGL. Try a browser with graphics acceleration enabled.</p><button onClick={() => window.location.reload()}>Try again</button></div> : this.props.children;
  }
}

export default function TempleExplorer() {
  const [mood, setMood] = useState<Mood>('sunset');
  const [view, setView] = useState<View>('perspective');
  const [lod, setLod] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [ready, setReady] = useState(false);
  const [motion, setMotion] = useState(false);
  const [reset, setReset] = useState(0);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { setMotion(query.matches); if (query.matches) setRotating(false); };
    update(); query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const variant = manifest.variants[lod];
  return <main className={`temple-study temple-${mood}`}>
    <header className="temple-header">
      <a className="temple-wordmark" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/`}>Bali Bali<span>Explorations</span></a>
      <span className="temple-header-note">An architectural study</span>
      <span className="temple-tag">Interactive 3D</span>
    </header>

    <section className="temple-stage" aria-label="Interactive temple model">
      <SceneBoundary><TempleScene mood={mood} view={view} lod={lod} exploded={exploded} wireframe={wireframe} rotating={rotating} reducedMotion={motion} reset={reset} onReady={setReady} /></SceneBoundary>
      {!ready && <div className="temple-loading" role="status"><span />Preparing the temple…</div>}
    </section>

    <div className="temple-editorial">
      <p className="temple-eyebrow">Stone. Light. Symmetry.</p>
      <h1>Mandala<span>A world within.</span></h1>
      <p className="temple-description">Step back to see the whole.{' '}<br />Look closer to discover the detail.</p>
      <div className="temple-moods" role="group" aria-label="Lighting mood">
        {(['sunset', 'daylight', 'moonlight'] as Mood[]).map((value) => <button key={value} aria-pressed={mood === value} onClick={() => setMood(value)}><i className={`mood-${value}`} />{value === 'sunset' ? 'Golden hour' : value === 'daylight' ? 'Daylight' : 'Moonlight'}</button>)}
      </div>
    </div>

    <aside className="temple-tools" aria-label="Model controls">
      <p className="temple-control-label">Your perspective</p>
      <div className="temple-views" role="group" aria-label="Camera view">
        {(['perspective', 'front', 'plan'] as View[]).map((value) => <button key={value} aria-pressed={view === value} onClick={() => { setView(value); setReset(n => n + 1); }}>{value === 'perspective' ? 'Overview' : value === 'front' ? 'Elevation' : 'From above'}</button>)}
      </div>
      <div className="temple-switches">
        <button aria-pressed={exploded} onClick={() => setExploded(!exploded)}><span>Separate the layers</span><i /></button>
        <button aria-pressed={wireframe} onClick={() => setWireframe(!wireframe)}><span>Reveal the mesh</span><i /></button>
        <button aria-pressed={rotating} onClick={() => setRotating(!rotating)}><span>Slow orbit</span><i /></button>
      </div>
      <label className="temple-detail">Model detail<select value={lod} onChange={event => { const next = Number(event.target.value); if (next !== lod) { setReady(false); setLod(next); } }}><option value={0}>High · LOD 0</option><option value={1}>Medium · LOD 1</option><option value={2}>Low · LOD 2</option></select></label>
      <button className="temple-reset" onClick={() => { setView('perspective'); setExploded(false); setWireframe(false); setRotating(false); setReset(n => n + 1); }}>Reset the view</button>
    </aside>

    <footer className="temple-footer">
      <p className="temple-gesture">Drag to explore<span>Scroll to zoom · Right-drag to pan</span></p>
      <dl><div><dt>Triangles</dt><dd>{variant.triangles.toLocaleString('en-US')}</dd></div><div><dt>Geometry groups</dt><dd>7</dd></div><div><dt>Web asset</dt><dd>{(variant.bytes / 1e6).toFixed(2)} <small>MB</small></dd></div></dl>
      <p className="temple-provenance">Supplied model · Local concept study</p>
    </footer>
  </main>;
}
