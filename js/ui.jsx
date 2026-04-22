// ui.jsx — React UI overlay: top bar, layer panel, info panel, mode toggle
const { useState, useEffect, useMemo, useRef } = React;

// ============ Shared tokens ============
const UI = {
  bg: 'rgba(255,255,255,0.92)',
  border: 'rgba(30,30,40,0.08)',
  text: '#1a1d24',
  dim: '#6b7280',
  accent: '#2b5f9e',
  shadow: '0 8px 30px rgba(20,30,50,0.08), 0 1px 3px rgba(20,30,50,0.04)',
  font: '"Inter Tight", "Söhne", -apple-system, BlinkMacSystemFont, "SF Pro", Helvetica, Arial, sans-serif',
  mono: '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace',
};

// ============ Icons (inline SVG) ============
const Icon = {
  orbit: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="4" ry="10"/></svg>,
  walk: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="13" cy="4" r="2"/><path d="M9 20l2-6-2-4 3-4 3 4-1 2v8"/><path d="M7 13l3-3"/></svg>,
  upload: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3v14M6 9l6-6 6 6M4 21h16"/></svg>,
  close: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18"/></svg>,
  layers: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5"/></svg>,
  search: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>,
  info: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 8v.01M11 12h1v5h1"/></svg>,
  play: <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>,
  pdf: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/></svg>,
  photo: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="11" r="2"/><path d="M21 17l-5-5-10 7"/></svg>,
  home: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-5v-6h-4v6H5a1 1 0 01-1-1v-9z"/></svg>,
};

// ============ Category config ============
const CATEGORIES = [
  { id: 'tower',             label: 'Towers',            color: '#4b6580', count: 0 },
  { id: 'midrise',           label: 'Mid-rise',          color: '#7a8498', count: 0 },
  { id: 'historic',          label: 'Historic',          color: '#a6835a', count: 0 },
  { id: 'civic',             label: 'Civic',             color: '#5a6470', count: 0 },
  { id: 'cultural',          label: 'Cultural',          color: '#8c7656', count: 0 },
  { id: 'residential',       label: 'Residential',       color: '#8a9272', count: 0 },
  { id: 'park',              label: 'Parks & Plazas',    color: '#6a8c48', count: 0 },
  { id: 'proposed',          label: 'Proposed',          color: '#5685b4', count: 0 },
  { id: 'underconstruction', label: 'Under Construction',color: '#c19a3f', count: 0 },
];

const LAYERS = [
  { id: 'buildings', label: 'Buildings' },
  { id: 'streets',   label: 'Streets & Roads' },
  { id: 'fillers',   label: 'Context Blocks' },
  { id: 'labels',    label: 'Building Labels' },
  { id: 'shadows',   label: 'Shadows' },
];

// ============ Top bar ============
function TopBar({ modelName, mode, onMode, onReset, onUpload, uploading, search, setSearch, results, onSelectResult }) {
  const [showResults, setShowResults] = useState(false);
  return (
    <div style={{
      position: 'absolute', top: 16, left: 16, right: 16, zIndex: 10,
      display: 'flex', alignItems: 'center', gap: 12, pointerEvents: 'none',
    }}>
      {/* Brand / title */}
      <div style={{
        pointerEvents: 'auto',
        background: UI.bg, backdropFilter: 'blur(20px)',
        border: `1px solid ${UI.border}`, borderRadius: 12,
        padding: '10px 16px', boxShadow: UI.shadow,
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 26, height: 26, borderRadius: 6,
          background: 'linear-gradient(135deg, #2b5f9e 0%, #6a8c48 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ width: 10, height: 10, background: 'white', borderRadius: 2 }}/>
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: UI.text, letterSpacing: '-0.01em' }}>
            {modelName}
          </div>
          <div style={{ fontSize: 11, color: UI.dim, fontFamily: UI.mono }}>
            Site Plan · Interactive
          </div>
        </div>
      </div>

      {/* Search */}
      <div style={{
        pointerEvents: 'auto',
        position: 'relative', flex: '0 1 340px',
      }}>
        <div style={{
          background: UI.bg, backdropFilter: 'blur(20px)',
          border: `1px solid ${UI.border}`, borderRadius: 12,
          padding: '0 14px', boxShadow: UI.shadow,
          display: 'flex', alignItems: 'center', gap: 10, height: 44,
        }}>
          <span style={{ color: UI.dim }}>{Icon.search}</span>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setShowResults(true); }}
            onFocus={() => setShowResults(true)}
            onBlur={() => setTimeout(() => setShowResults(false), 200)}
            placeholder="Search buildings, streets, districts…"
            style={{
              flex: 1, border: 'none', outline: 'none', background: 'transparent',
              fontFamily: UI.font, fontSize: 13, color: UI.text,
            }}/>
        </div>
        {showResults && search && results.length > 0 && (
          <div style={{
            position: 'absolute', top: 48, left: 0, right: 0,
            background: 'white', border: `1px solid ${UI.border}`, borderRadius: 10,
            boxShadow: UI.shadow, overflow: 'hidden', maxHeight: 320, overflowY: 'auto',
          }}>
            {results.slice(0, 8).map((r) => (
              <div key={r.id}
                onMouseDown={() => { onSelectResult(r); setShowResults(false); }}
                style={{
                  padding: '10px 14px', cursor: 'pointer',
                  borderBottom: `1px solid ${UI.border}`,
                  fontFamily: UI.font,
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#f6f5f0'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
              >
                <div style={{ fontSize: 13, fontWeight: 500, color: UI.text }}>{r.name}</div>
                <div style={{ fontSize: 11, color: UI.dim, fontFamily: UI.mono, marginTop: 2 }}>
                  {r.category} · {r.height}m
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ flex: 1 }}/>

      {/* Mode toggle */}
      <div style={{
        pointerEvents: 'auto',
        background: UI.bg, backdropFilter: 'blur(20px)',
        border: `1px solid ${UI.border}`, borderRadius: 12,
        padding: 4, boxShadow: UI.shadow,
        display: 'flex', alignItems: 'center', gap: 2,
      }}>
        <ModeBtn active={mode === 'orbit'} onClick={() => onMode('orbit')} icon={Icon.orbit} label="Orbit"/>
        <ModeBtn active={mode === 'walk'}  onClick={() => onMode('walk')}  icon={Icon.walk}  label="Walk"/>
      </div>

      {/* Reset view */}
      <button onClick={onReset} style={{
        pointerEvents: 'auto',
        background: UI.bg, backdropFilter: 'blur(20px)',
        border: `1px solid ${UI.border}`, borderRadius: 12,
        padding: '0 14px', height: 44, boxShadow: UI.shadow,
        fontFamily: UI.font, fontSize: 12, fontWeight: 500, color: UI.text,
        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
      }}>
        {Icon.home} Reset view
      </button>

      {/* Upload */}
      <label style={{
        pointerEvents: 'auto',
        background: UI.text, color: 'white', borderRadius: 12,
        padding: '0 16px', height: 44, boxShadow: UI.shadow,
        fontFamily: UI.font, fontSize: 12, fontWeight: 500,
        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7,
      }}>
        {uploading ? (
          <>
            <div style={{ width: 12, height: 12, border: '1.5px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }}/>
            Loading…
          </>
        ) : (
          <>{Icon.upload} Upload model</>
        )}
        <input type="file" accept=".glb,.gltf,.obj,.fbx,.dae,.skp"
          onChange={(e) => { if (e.target.files[0]) onUpload(e.target.files[0]); e.target.value = ''; }}
          style={{ display: 'none' }}/>
      </label>
    </div>
  );
}

function ModeBtn({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} style={{
      height: 36, padding: '0 14px', border: 'none', borderRadius: 8,
      background: active ? UI.text : 'transparent',
      color: active ? 'white' : UI.text,
      fontFamily: UI.font, fontSize: 12, fontWeight: 500,
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
      transition: 'all 0.15s',
    }}>
      {icon} {label}
    </button>
  );
}

// ============ Layer Panel (left) ============
function LayerPanel({ layers, setLayers, categoryCounts, categoryFilter, setCategoryFilter, phaseFilter, setPhaseFilter }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div style={{
      position: 'absolute', top: 80, left: 16, zIndex: 9,
      width: collapsed ? 48 : 260,
      background: UI.bg, backdropFilter: 'blur(20px)',
      border: `1px solid ${UI.border}`, borderRadius: 12,
      boxShadow: UI.shadow, overflow: 'hidden',
      transition: 'width 0.2s ease',
      maxHeight: 'calc(100vh - 110px)',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{
        padding: collapsed ? '12px 14px' : '14px 16px',
        display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: collapsed ? 'none' : `1px solid ${UI.border}`,
        cursor: 'pointer',
      }} onClick={() => setCollapsed(!collapsed)}>
        <span style={{ color: UI.text }}>{Icon.layers}</span>
        {!collapsed && (
          <>
            <div style={{ fontSize: 12, fontWeight: 600, color: UI.text, letterSpacing: '0.02em', textTransform: 'uppercase', flex: 1 }}>
              Layers
            </div>
            <span style={{ color: UI.dim, fontSize: 12 }}>—</span>
          </>
        )}
      </div>

      {!collapsed && (
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {/* Display layers */}
          <div style={{ padding: '12px 16px 8px' }}>
            {LAYERS.map((l) => (
              <Toggle key={l.id} label={l.label}
                on={layers[l.id]}
                onChange={(v) => setLayers({ ...layers, [l.id]: v })}/>
            ))}
          </div>

          <div style={{ height: 1, background: UI.border, margin: '4px 16px' }}/>

          {/* Category filter */}
          <div style={{ padding: '12px 16px 8px' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: UI.dim, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
              Building Category
            </div>
            {CATEGORIES.map((c) => {
              const cnt = categoryCounts[c.id] || 0;
              const on = categoryFilter[c.id];
              return (
                <div key={c.id}
                  onClick={() => setCategoryFilter({ ...categoryFilter, [c.id]: !on })}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '7px 0', cursor: 'pointer',
                    opacity: cnt === 0 ? 0.35 : 1,
                  }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: 4,
                    background: on ? c.color : 'transparent',
                    border: `1.5px solid ${on ? c.color : '#c0bcae'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.12s',
                  }}>
                    {on && <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="white" strokeWidth="2"><path d="M1 5l2.5 2.5L9 2"/></svg>}
                  </div>
                  <div style={{ fontSize: 12, color: UI.text, flex: 1 }}>{c.label}</div>
                  <div style={{ fontSize: 10, color: UI.dim, fontFamily: UI.mono }}>{cnt}</div>
                </div>
              );
            })}
          </div>

          <div style={{ height: 1, background: UI.border, margin: '4px 16px' }}/>

          {/* Phase filter */}
          <div style={{ padding: '12px 16px 16px' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: UI.dim, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
              Development Phase
            </div>
            {['existing', 'under-construction', 'proposed'].map((p) => (
              <Toggle key={p}
                label={p.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                on={phaseFilter[p]}
                onChange={(v) => setPhaseFilter({ ...phaseFilter, [p]: v })}
                dot={p === 'existing' ? '#7a8498' : p === 'under-construction' ? '#c19a3f' : '#5685b4'}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Toggle({ label, on, onChange, dot }) {
  return (
    <div onClick={() => onChange(!on)}
      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', cursor: 'pointer' }}>
      <div style={{
        width: 28, height: 16, borderRadius: 8,
        background: on ? UI.text : '#d5d1c2',
        position: 'relative', transition: 'background 0.15s',
        flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', top: 2, left: on ? 14 : 2,
          width: 12, height: 12, borderRadius: '50%', background: 'white',
          transition: 'left 0.15s', boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
        }}/>
      </div>
      {dot && <div style={{ width: 7, height: 7, borderRadius: '50%', background: dot }}/>}
      <div style={{ fontSize: 12, color: UI.text, flex: 1 }}>{label}</div>
    </div>
  );
}

// ============ Info Panel (right) ============
function InfoPanel({ building, onClose, onFocus, catColor }) {
  const [tab, setTab] = useState('overview');
  useEffect(() => { setTab('overview'); }, [building && building.id]);

  if (!building) return null;

  const b = building;
  const phaseLabel = {
    existing: 'Existing',
    'under-construction': 'Under Construction',
    proposed: 'Proposed',
  }[b.phase?.status] || '—';
  const phaseColor = {
    existing: '#5a6470',
    'under-construction': '#c19a3f',
    proposed: '#5685b4',
  }[b.phase?.status] || UI.dim;

  return (
    <div style={{
      position: 'absolute', top: 80, right: 16, bottom: 16, width: 400,
      zIndex: 10,
      background: 'white',
      border: `1px solid ${UI.border}`, borderRadius: 12,
      boxShadow: '0 20px 60px rgba(20,30,50,0.15), 0 2px 8px rgba(20,30,50,0.05)',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
      animation: 'panelIn 0.28s cubic-bezier(.2,.8,.3,1)',
    }}>
      {/* Header */}
      <div style={{ padding: '18px 20px 14px', borderBottom: `1px solid ${UI.border}` }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div style={{
                fontSize: 10, fontWeight: 600, color: catColor,
                letterSpacing: '0.1em', textTransform: 'uppercase',
                padding: '3px 8px', background: catColor + '15', borderRadius: 4,
              }}>
                {b.category}
              </div>
              <div style={{
                fontSize: 10, fontWeight: 500, color: phaseColor,
                letterSpacing: '0.04em',
                display: 'flex', alignItems: 'center', gap: 5,
              }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: phaseColor }}/>
                {phaseLabel}
              </div>
            </div>
            <div style={{
              fontSize: 22, fontWeight: 600, color: UI.text,
              letterSpacing: '-0.02em', lineHeight: 1.15,
              fontFamily: UI.font,
            }}>{b.name}</div>
          </div>
          <button onClick={onClose} style={{
            width: 28, height: 28, border: 'none', background: '#f3f0e8',
            borderRadius: 8, cursor: 'pointer', color: UI.text,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{Icon.close}</button>
        </div>

        {/* Quick action */}
        <div style={{ display: 'flex', gap: 6, marginTop: 14 }}>
          <button onClick={onFocus} style={{
            flex: 1, padding: '8px 12px', border: `1px solid ${UI.border}`,
            background: UI.text, color: 'white', borderRadius: 8,
            fontFamily: UI.font, fontSize: 11, fontWeight: 500, cursor: 'pointer',
          }}>Focus in 3D</button>
          <button style={{
            padding: '8px 12px', border: `1px solid ${UI.border}`,
            background: 'white', color: UI.text, borderRadius: 8,
            fontFamily: UI.font, fontSize: 11, fontWeight: 500, cursor: 'pointer',
          }}>Share</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', padding: '0 16px',
        borderBottom: `1px solid ${UI.border}`, gap: 2,
      }}>
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'stats', label: 'Stats' },
          { id: 'sustainability', label: 'Sustainability' },
          { id: 'media', label: 'Media' },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: '12px 10px', border: 'none', background: 'transparent',
            fontFamily: UI.font, fontSize: 12,
            fontWeight: tab === t.id ? 600 : 400,
            color: tab === t.id ? UI.text : UI.dim,
            borderBottom: `2px solid ${tab === t.id ? UI.text : 'transparent'}`,
            marginBottom: -1, cursor: 'pointer', transition: 'all 0.12s',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        {tab === 'overview' && <TabOverview b={b}/>}
        {tab === 'stats' && <TabStats b={b}/>}
        {tab === 'sustainability' && <TabSustain b={b}/>}
        {tab === 'media' && <TabMedia b={b}/>}
      </div>
    </div>
  );
}

function TabOverview({ b }) {
  return (
    <div>
      {/* Photo placeholder */}
      <div style={{
        width: '100%', aspectRatio: '16/9', borderRadius: 8,
        background: 'linear-gradient(135deg, #e8e6df 0%, #d5d0c3 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 16, position: 'relative', overflow: 'hidden',
      }}>
        <svg width="60" height="60" viewBox="0 0 60 60" style={{ opacity: 0.3 }}>
          <rect x="8" y="20" width="14" height="32" fill="#6b7280"/>
          <rect x="24" y="8" width="16" height="44" fill="#4b5563"/>
          <rect x="42" y="28" width="12" height="24" fill="#6b7280"/>
        </svg>
        <div style={{
          position: 'absolute', bottom: 8, right: 10,
          fontSize: 10, color: UI.dim, fontFamily: UI.mono,
        }}>photo placeholder</div>
      </div>

      <div style={{
        fontSize: 13.5, lineHeight: 1.6, color: UI.text,
        fontFamily: UI.font, textWrap: 'pretty',
      }}>
        {b.description}
      </div>

      {/* Timeline */}
      {b.phase && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: UI.dim, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
            Timeline
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: UI.mono, fontSize: 12 }}>
            <div style={{ fontWeight: 600, color: UI.text }}>{b.phase.year}</div>
            <div style={{ flex: 1, height: 2, background: '#e5e0d0', borderRadius: 1, position: 'relative' }}>
              <div style={{
                position: 'absolute', left: 0, top: -3, width: 8, height: 8,
                borderRadius: '50%', background: UI.accent,
              }}/>
            </div>
            <div style={{ color: UI.dim }}>
              {b.phase.status === 'proposed' ? 'Projected' : b.phase.status === 'under-construction' ? 'Completion' : 'Completed'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabStats({ b }) {
  const entries = Object.entries(b.stats || {});
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: UI.border, borderRadius: 8, overflow: 'hidden' }}>
        {entries.map(([k, v]) => (
          <div key={k} style={{ background: 'white', padding: '14px 14px' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: UI.dim, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>
              {k}
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, color: UI.text, fontFamily: UI.font, letterSpacing: '-0.01em' }}>
              {v}
            </div>
          </div>
        ))}
      </div>

      {b.footprint && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: UI.dim, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
            Footprint
          </div>
          <div style={{ fontFamily: UI.mono, fontSize: 12, color: UI.text, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div><span style={{ color: UI.dim }}>W×D:</span> {b.footprint.w}×{b.footprint.d} m</div>
            <div><span style={{ color: UI.dim }}>Area:</span> {(b.footprint.w * b.footprint.d).toLocaleString()} m²</div>
            <div><span style={{ color: UI.dim }}>X:</span> {b.footprint.x}</div>
            <div><span style={{ color: UI.dim }}>Z:</span> {b.footprint.z}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabSustain({ b }) {
  const s = b.sustainability || {};
  const score = s.score || 0;
  return (
    <div>
      {/* Score gauge */}
      <div style={{
        background: '#f6f5f0', borderRadius: 10, padding: 20,
        display: 'flex', alignItems: 'center', gap: 20,
      }}>
        <div style={{ position: 'relative', width: 100, height: 100 }}>
          <svg width="100" height="100" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e0d0" strokeWidth="8"/>
            <circle cx="50" cy="50" r="42" fill="none"
              stroke={score >= 80 ? '#6a8c48' : score >= 65 ? '#c19a3f' : '#b85c3f'}
              strokeWidth="8" strokeLinecap="round"
              strokeDasharray={`${(score / 100) * 263.9} 263.9`}
              transform="rotate(-90 50 50)"/>
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: UI.text, fontFamily: UI.font }}>{score}</div>
            <div style={{ fontSize: 9, color: UI.dim, fontFamily: UI.mono, letterSpacing: '0.08em' }}>/ 100</div>
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: UI.dim, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>
            Green Score
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: UI.text, marginBottom: 10 }}>
            {score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : 'Improving'}
          </div>
          <div style={{ fontSize: 11, color: UI.dim, lineHeight: 1.5 }}>
            Composite of energy, water, materials, and site performance.
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
        <StatMini label="LEED" value={s.leed || '—'}/>
        <StatMini label="Energy Use" value={`${s.energyUse || '—'} kWh/m²`}/>
      </div>

      {/* Bars */}
      <div style={{ marginTop: 20 }}>
        {[
          { label: 'Energy Efficiency', val: Math.min(100, 180 - (s.energyUse || 150)), color: '#6a8c48' },
          { label: 'Water Management', val: score * 0.9, color: '#4b85a8' },
          { label: 'Materials & Waste', val: score * 0.85, color: '#a6835a' },
          { label: 'Site & Transport', val: score * 1.05 > 100 ? 100 : score * 1.05, color: '#8a9272' },
        ].map((r) => (
          <div key={r.label} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
              <div style={{ fontSize: 11, color: UI.text }}>{r.label}</div>
              <div style={{ fontSize: 11, color: UI.dim, fontFamily: UI.mono }}>{Math.round(r.val)}</div>
            </div>
            <div style={{ height: 4, background: '#e5e0d0', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{
                width: `${r.val}%`, height: '100%', background: r.color,
                borderRadius: 2, transition: 'width 0.4s ease',
              }}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatMini({ label, value }) {
  return (
    <div style={{ background: '#f6f5f0', padding: '12px 14px', borderRadius: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: UI.dim, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 3 }}>
        {label}
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: UI.text }}>{value}</div>
    </div>
  );
}

function TabMedia({ b }) {
  const m = b.media || {};
  return (
    <div>
      {m.hasVideo && (
        <div style={{
          aspectRatio: '16/9', background: '#1a1d24', borderRadius: 8,
          position: 'relative', marginBottom: 14, overflow: 'hidden',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: '50%',
            background: 'rgba(255,255,255,0.9)', color: UI.text,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>{Icon.play}</div>
          <div style={{
            position: 'absolute', bottom: 10, left: 12,
            fontSize: 11, color: 'white', fontFamily: UI.mono, opacity: 0.7,
          }}>Walkthrough · 2:14</div>
        </div>
      )}

      {(m.photos || 0) > 0 && (
        <div style={{ marginBottom: 14 }}>
          <SectionLabel>Photos · {m.photos}</SectionLabel>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {Array.from({ length: Math.min(6, m.photos) }).map((_, i) => (
              <div key={i} style={{
                aspectRatio: '1', background: `linear-gradient(${135 + i * 30}deg, #e8e6df, #c5beaa)`,
                borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: UI.dim,
              }}>{Icon.photo}</div>
            ))}
          </div>
        </div>
      )}

      {(m.pdfs || 0) > 0 && (
        <div>
          <SectionLabel>Documents · {m.pdfs}</SectionLabel>
          {Array.from({ length: m.pdfs }).map((_, i) => (
            <div key={i} style={{
              padding: '10px 12px', border: `1px solid ${UI.border}`,
              borderRadius: 8, marginBottom: 6,
              display: 'flex', alignItems: 'center', gap: 10,
              cursor: 'pointer',
            }}>
              <div style={{ color: UI.dim }}>{Icon.pdf}</div>
              <div style={{ flex: 1, fontSize: 12, color: UI.text }}>
                {['Design brief', 'Site plan set', 'Sustainability report', 'Massing study'][i] || 'Document ' + (i + 1)}.pdf
              </div>
              <div style={{ fontSize: 10, color: UI.dim, fontFamily: UI.mono }}>
                {Math.round(200 + Math.random() * 800)} KB
              </div>
            </div>
          ))}
        </div>
      )}

      {!m.hasVideo && !m.photos && !m.pdfs && (
        <div style={{ color: UI.dim, fontSize: 13, textAlign: 'center', padding: '40px 0' }}>
          No media attached yet.
        </div>
      )}
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 600, color: UI.dim,
      letterSpacing: '0.08em', textTransform: 'uppercase',
      marginBottom: 10,
    }}>{children}</div>
  );
}

// ============ Hover tooltip ============
function HoverTip({ building }) {
  if (!building) return null;
  return (
    <div style={{
      position: 'absolute', bottom: 16, left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(26,29,36,0.92)', color: 'white',
      padding: '8px 14px', borderRadius: 8,
      fontFamily: UI.font, fontSize: 12,
      display: 'flex', alignItems: 'center', gap: 10,
      boxShadow: UI.shadow, zIndex: 8, pointerEvents: 'none',
    }}>
      <div style={{ fontWeight: 600 }}>{building.name}</div>
      <div style={{ opacity: 0.6, fontFamily: UI.mono, fontSize: 11 }}>
        {building.category} · {building.height}m
      </div>
      <div style={{ opacity: 0.5, fontSize: 11, marginLeft: 6 }}>Click to open →</div>
    </div>
  );
}

// ============ Walk mode helper ============
function WalkHelper({ active, locked }) {
  if (!active) return null;
  return (
    <div style={{
      position: 'absolute', bottom: 16, left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(26,29,36,0.92)', color: 'white',
      padding: '10px 18px', borderRadius: 10,
      fontFamily: UI.font, fontSize: 12,
      display: 'flex', alignItems: 'center', gap: 14,
      boxShadow: UI.shadow, zIndex: 8,
    }}>
      {!locked ? (
        <>
          <div style={{ fontSize: 11, opacity: 0.7 }}>Click viewport to activate · </div>
          <kbd style={kbdStyle}>W A S D</kbd> move
          <kbd style={kbdStyle}>Shift</kbd> run
          <kbd style={kbdStyle}>Mouse</kbd> look
          <kbd style={kbdStyle}>Esc</kbd> exit
        </>
      ) : (
        <>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#6a8c48' }}/>
          Walking · <kbd style={kbdStyle}>Esc</kbd> exit
        </>
      )}
    </div>
  );
}

const kbdStyle = {
  fontFamily: UI.mono, fontSize: 10, padding: '3px 7px',
  background: 'rgba(255,255,255,0.12)', borderRadius: 4,
  border: '1px solid rgba(255,255,255,0.15)',
};

// ============ Status / compass ============
function Compass({ mode }) {
  return (
    <div style={{
      position: 'absolute', bottom: 16, right: 16, zIndex: 8,
      width: 54, height: 54, borderRadius: '50%',
      background: UI.bg, backdropFilter: 'blur(20px)',
      border: `1px solid ${UI.border}`, boxShadow: UI.shadow,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: UI.mono, fontSize: 10, color: UI.dim,
      letterSpacing: '0.1em',
    }}>
      <div style={{ position: 'absolute', top: 6, color: UI.text, fontWeight: 600 }}>N</div>
      <div style={{ position: 'absolute', bottom: 6 }}>S</div>
      <div style={{ position: 'absolute', left: 6 }}>W</div>
      <div style={{ position: 'absolute', right: 6 }}>E</div>
      <div style={{ width: 2, height: 16, background: UI.accent, borderRadius: 1 }}/>
    </div>
  );
}

// ============ Main App ============
function App({ viewer }) {
  const [modelName, setModelName] = useState('Downtown Dallas');
  const [mode, setMode] = useState('orbit');
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [walkLocked, setWalkLocked] = useState(false);
  const [search, setSearch] = useState('');

  const [layers, setLayers] = useState({
    buildings: true, streets: true, fillers: true, labels: false, shadows: true,
  });
  const [categoryFilter, setCategoryFilter] = useState(
    CATEGORIES.reduce((m, c) => ({ ...m, [c.id]: true }), {})
  );
  const [phaseFilter, setPhaseFilter] = useState({
    existing: true, 'under-construction': true, proposed: true,
  });

  // Wire viewer callbacks
  useEffect(() => {
    viewer.onSelect = (b) => setSelected(b);
    viewer.onHover = (b) => setHovered(b);
    viewer.onWalkLockChange = (l) => setWalkLocked(l);
  }, [viewer]);

  // Apply layer/filter changes
  useEffect(() => { viewer.applyLayers(layers); }, [layers]);
  useEffect(() => { viewer.applyFilters(categoryFilter, phaseFilter); },
    [categoryFilter, phaseFilter]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const b of (window.DALLAS_DATA.buildings || [])) {
      counts[b.category] = (counts[b.category] || 0) + 1;
    }
    return counts;
  }, []);

  // Search
  const results = useMemo(() => {
    if (!search) return [];
    const q = search.toLowerCase();
    return window.DALLAS_DATA.buildings.filter((b) =>
      b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)
    );
  }, [search]);

  async function handleUpload(file) {
    setUploading(true);
    try {
      await viewer.loadUserModel(file);
      setModelName(file.name.replace(/\.[^.]+$/, ''));
    } catch (e) {
      alert(e.message || 'Could not load file');
    } finally {
      setUploading(false);
    }
  }

  function handleMode(m) {
    setMode(m);
    viewer.setMode(m);
  }

  function handleReset() {
    viewer.resetView();
  }

  const selCat = selected && (CATEGORIES.find((c) => c.id === selected.category) || CATEGORIES[0]);

  return (
    <>
      <TopBar
        modelName={modelName}
        mode={mode} onMode={handleMode}
        onReset={handleReset}
        onUpload={handleUpload}
        uploading={uploading}
        search={search} setSearch={setSearch}
        results={results}
        onSelectResult={(b) => { viewer.selectBuilding(b.id); viewer.focusBuilding(b.id); setSearch(''); }}
      />

      <LayerPanel
        layers={layers} setLayers={setLayers}
        categoryCounts={categoryCounts}
        categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter}
        phaseFilter={phaseFilter} setPhaseFilter={setPhaseFilter}
      />

      <InfoPanel
        building={selected}
        catColor={selCat ? selCat.color : UI.accent}
        onClose={() => { setSelected(null); viewer.clearSelection(); }}
        onFocus={() => selected && viewer.focusBuilding(selected.id)}
      />

      {mode === 'orbit' && !selected && <HoverTip building={hovered}/>}
      <WalkHelper active={mode === 'walk'} locked={walkLocked}/>
      {!selected && <Compass mode={mode}/>}
    </>
  );
}

window.renderUI = function (viewer) {
  const root = ReactDOM.createRoot(document.getElementById('ui'));
  root.render(<App viewer={viewer}/>);
};
