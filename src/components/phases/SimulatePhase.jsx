import { useState, useEffect, useRef } from 'react';
import { narrate, stopNarration, sounds } from '../../utils/audio';
import { simulateNarration } from '../../utils/narration';
import { getRectangleMetrics, orderPolygonPoints } from '../../utils/geometry';

// ─── Station 1: Art Day Blueprint Designer (Grade 7 Real-World Scale Grid) ───
const BLUEPRINT_ROUNDS = [
  {
    title: "Mike's Picture Frame",
    spec: 'Build a rectangle with Width = 40 cm and Height = 30 cm',
    hint: '4 grid spaces across (40 cm) × 3 grid spaces down (30 cm).',
    validate: (m) => m.isRect && m.widthCm === 40 && m.heightCm === 30,
    wrongSpecMsg: (m) =>
      `Valid rectangle (${m.widthCm} × ${m.heightCm} cm), but Mike needs 40 cm × 30 cm!`,
  },
  {
    title: "Sarah's Art Day Poster",
    spec: 'Build any rectangle with Perimeter = 140 cm',
    hint: 'Perimeter = 2 × (L + W) = 140 cm, so L + W must equal 70 cm (e.g. 40 × 30 or 50 × 20).',
    validate: (m) => m.isRect && m.perimeterCm === 140,
    wrongSpecMsg: (m) =>
      `Valid rectangle (P = ${m.perimeterCm} cm), but Sarah needs Perimeter = 140 cm!`,
  },
  {
    title: 'Classroom Display Board',
    spec: 'Build any rectangle with Area = 1,200 cm²',
    hint: 'Area = L × W = 1,200 cm² (try 40 cm × 30 cm or 60 cm × 20 cm).',
    validate: (m) => m.isRect && m.areaCm2 === 1200,
    wrongSpecMsg: (m) =>
      `Valid rectangle (Area = ${m.areaCm2} cm²), but the board needs Area = 1,200 cm²!`,
  },
];

function BlueprintDesignerStation({ onComplete, audioEnabled }) {
  const [points, setPoints] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | correct | wrong
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [round, setRound] = useState(0);
  const timerRef = useRef(null);

  const GRID_SIZE = 7; // 0..6 => 0..60 cm
  const DOT_SIZE = 42;
  const CM_PER_UNIT = 10;
  const challenge = BLUEPRINT_ROUNDS[round];

  useEffect(() => {
    const handle = narrate(simulateNarration('builder'), audioEnabled);
    return () => {
      if (handle?.cancel) handle.cancel();
      stopNarration();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [audioEnabled]);

  const metrics = getRectangleMetrics(points, DOT_SIZE, CM_PER_UNIT);
  const ordered = points.length >= 3 ? orderPolygonPoints(points) : points;

  const handleDotClick = (row, col) => {
    if (status !== 'idle' || points.length >= 4) return;
    if (points.some((p) => p.row === row && p.col === col)) return;

    sounds.click();
    const x = col * DOT_SIZE + DOT_SIZE / 2;
    const y = row * DOT_SIZE + DOT_SIZE / 2;
    const newPoints = [...points, { x, y, row, col }];
    setPoints(newPoints);
    setFeedbackMsg('');

    if (newPoints.length === 4) {
      const m = getRectangleMetrics(newPoints, DOT_SIZE, CM_PER_UNIT);
      const isValidSpec = challenge.validate(m);
      setStatus(isValidSpec ? 'correct' : 'wrong');

      if (isValidSpec) {
        sounds.correct();
        setFeedbackMsg(
          `Spot on! ${m.widthCm} cm × ${m.heightCm} cm (P = ${m.perimeterCm} cm, A = ${m.areaCm2} cm²)`
        );
        timerRef.current = setTimeout(() => {
          if (round >= BLUEPRINT_ROUNDS.length - 1) {
            onComplete();
          } else {
            setRound((r) => r + 1);
            setPoints([]);
            setStatus('idle');
            setFeedbackMsg('');
          }
        }, 1500);
      } else {
        sounds.wrong();
        if (!m.isRect) {
          setFeedbackMsg(
            !m.rightAngles
              ? 'Not a rectangle — all 4 corners must be 90° right angles!'
              : 'Not a rectangle — opposite sides must be equal and non-zero!'
          );
        } else {
          setFeedbackMsg(challenge.wrongSpecMsg(m));
        }
      }
    }
  };

  const handleUndo = () => {
    if (status === 'correct') return;
    setPoints((prev) => prev.slice(0, -1));
    setStatus('idle');
    setFeedbackMsg('');
  };

  const handleClear = () => {
    if (status === 'correct') return;
    setPoints([]);
    setStatus('idle');
    setFeedbackMsg('');
  };

  const gridPx = GRID_SIZE * DOT_SIZE;

  return (
    <div className="sim-station-wrap">
      <div className="simulate-header">
        <div className="simulate-label">🔨 Station 1: Art Day Blueprint Designer</div>
        <div className="simulate-sublabel">
          Scale: 1 grid unit = 10 cm • Round {round + 1}/{BLUEPRINT_ROUNDS.length}
        </div>
      </div>

      <div className="progress-dots" style={{ marginBottom: 12 }}>
        {BLUEPRINT_ROUNDS.map((_, i) => (
          <div
            key={i}
            className={`progress-dot ${i < round ? 'completed' : i === round ? 'active' : ''}`}
          />
        ))}
      </div>

      <div className="sim-challenge-banner">
        <div className="sim-challenge-title">{challenge.title}</div>
        <div className="sim-challenge-spec">{challenge.spec}</div>
        <div className="sim-challenge-hint">💡 {challenge.hint}</div>
      </div>

      <div className="sim-blueprint-layout">
        {/* Grid with cm rulers */}
        <div className="sim-grid-card">
          <div className="sim-ruler-top" style={{ width: gridPx, marginLeft: 28 }}>
            {Array.from({ length: GRID_SIZE }, (_, c) => (
              <span key={c} style={{ width: DOT_SIZE }}>
                {c * 10}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div className="sim-ruler-left" style={{ height: gridPx }}>
              {Array.from({ length: GRID_SIZE }, (_, r) => (
                <span key={r} style={{ height: DOT_SIZE }}>
                  {r * 10}
                </span>
              ))}
            </div>

            <div
              style={{
                position: 'relative',
                width: gridPx,
                height: gridPx,
                background: 'rgba(13, 27, 62, 0.75)',
                backgroundImage:
                  'linear-gradient(rgba(99,102,241,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.12) 1px, transparent 1px)',
                backgroundSize: `${DOT_SIZE}px ${DOT_SIZE}px`,
                borderRadius: 14,
                border: `2px solid ${status === 'correct'
                    ? 'var(--green)'
                    : status === 'wrong'
                      ? 'var(--red)'
                      : 'rgba(255,255,255,0.18)'
                  }`,
              }}
            >
              {/* Polygon fill & edges */}
              <svg
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                }}
              >
                {ordered.length === 4 && (
                  <polygon
                    points={ordered.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill={
                      status === 'correct'
                        ? 'rgba(76, 175, 80, 0.22)'
                        : status === 'wrong'
                          ? 'rgba(239, 83, 80, 0.18)'
                          : 'rgba(255, 193, 7, 0.14)'
                    }
                  />
                )}
                {ordered.length > 1 &&
                  ordered.map((p, i) => {
                    if (i >= ordered.length - 1 && ordered.length < 4) return null;
                    const next = ordered[(i + 1) % ordered.length];
                    const midX = (p.x + next.x) / 2;
                    const midY = (p.y + next.y) / 2;
                    const lenCm = Math.round(
                      (Math.hypot(next.x - p.x, next.y - p.y) / DOT_SIZE) * CM_PER_UNIT
                    );
                    const strokeColor =
                      status === 'correct'
                        ? '#4caf50'
                        : status === 'wrong'
                          ? '#ef5350'
                          : '#ffc107';
                    return (
                      <g key={i}>
                        <line
                          x1={p.x}
                          y1={p.y}
                          x2={next.x}
                          y2={next.y}
                          stroke={strokeColor}
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {ordered.length === 4 && lenCm > 0 && (
                          <g>
                            <rect
                              x={midX - 18}
                              y={midY - 9}
                              width={36}
                              height={18}
                              rx={4}
                              fill="rgba(10,10,46,0.9)"
                              stroke={strokeColor}
                              strokeWidth="1"
                            />
                            <text
                              x={midX}
                              y={midY + 4}
                              textAnchor="middle"
                              fill="#fff"
                              fontSize="10"
                              fontWeight="700"
                            >
                              {lenCm}cm
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
              </svg>

              {/* Grid pins with generous 34x34 hit target */}
              {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => {
                const row = Math.floor(i / GRID_SIZE);
                const col = i % GRID_SIZE;
                const isSelected = points.some((p) => p.row === row && p.col === col);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Grid pin ${col * 10}cm by ${row * 10}cm`}
                    onClick={() => handleDotClick(row, col)}
                    style={{
                      position: 'absolute',
                      left: col * DOT_SIZE + DOT_SIZE / 2 - 17,
                      top: row * DOT_SIZE + DOT_SIZE / 2 - 17,
                      width: 34,
                      height: 34,
                      background: 'transparent',
                      border: 'none',
                      cursor: status === 'idle' ? 'pointer' : 'default',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    <span
                      style={{
                        width: isSelected ? 14 : 10,
                        height: isSelected ? 14 : 10,
                        borderRadius: '50%',
                        background: isSelected ? '#ffc107' : 'rgba(255,255,255,0.28)',
                        boxShadow: isSelected ? '0 0 10px #ffc107' : 'none',
                        border: isSelected ? '2px solid #fff' : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 12 }}>
            <button
              className="btn btn-outline btn-sm"
              onClick={handleUndo}
              disabled={points.length === 0 || status === 'correct'}
            >
              ↩ Undo Pin
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={handleClear}
              disabled={points.length === 0 || status === 'correct'}
            >
              🗑 Clear
            </button>
          </div>
        </div>

        {/* Live Geometric Telemetry */}
        <div className="sim-telemetry-card">
          <div className="sim-telemetry-title">📐 Live Geometry Telemetry</div>
          <div className="sim-telemetry-row">
            <span>Corner Pins Placed</span>
            <strong>{points.length} / 4</strong>
          </div>
          <div className="sim-telemetry-row">
            <span>Opposite Sides Equal</span>
            <strong>
              {points.length < 4 ? '—' : metrics.oppositeEqual ? '✅ Yes' : '❌ No'}
            </strong>
          </div>
          <div className="sim-telemetry-row">
            <span>All 4 Angles = 90°</span>
            <strong>
              {points.length < 4
                ? '—'
                : metrics.rightAngles
                  ? '✅ 90°'
                  : `❌ (${metrics.anglesDeg.join('°, ')}°)`}
            </strong>
          </div>
          <div className="sim-telemetry-row">
            <span>Perimeter (2L + 2W)</span>
            <strong style={{ color: 'var(--gold)' }}>
              {points.length === 4 ? `${metrics.perimeterCm} cm` : '—'}
            </strong>
          </div>
          <div className="sim-telemetry-row">
            <span>Area (L × W)</span>
            <strong style={{ color: 'var(--gold)' }}>
              {points.length === 4 && metrics.isRect ? `${metrics.areaCm2} cm²` : '—'}
            </strong>
          </div>

          {feedbackMsg && (
            <div
              className={`sim-feedback-pill ${status === 'correct' ? 'correct' : 'wrong'
                }`}
            >
              {feedbackMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Station 2: Art Day Classroom Spotter (Real-World Image Inspection) ───
const SPOTTER_SCENES = [
  {
    title: 'Scene 1: Room 2B Classroom',
    subtitle: 'Find all 4 rectangular objects in the classroom. Watch out for non-rectangles!',
    image: '/assets/images/classroom.png',
    targets: [
      {
        id: 'window',
        label: 'Classroom Window',
        rect: { left: '10.5%', top: '12%', width: '33%', height: '43.5%' },
        detail: '120 cm × 150 cm • 4 straight sides, 4 right angles (90°), opposite sides equal.',
      },
      {
        id: 'poster',
        label: 'Recycle Poster',
        rect: { left: '46.5%', top: '21%', width: '22%', height: '30%' },
        detail: '60 cm × 85 cm • Top = Bottom (60 cm), Left = Right (85 cm), all 90° corners.',
      },
      {
        id: 'door',
        label: 'Doorway Frame',
        rect: { left: '71%', top: '23.5%', width: '25%', height: '61.5%' },
        detail: '90 cm × 210 cm • Tall vertical rectangle framing the classroom entrance.',
      },
      {
        id: 'tablet',
        label: 'Desk Tablet',
        rect: { left: '45.5%', top: '59%', width: '10.5%', height: '8.5%' },
        detail: '25 cm × 18 cm • Compact horizontal rectangle with 4 right-angle corners.',
      },
    ],
    distractors: [
      {
        id: 'clock',
        label: 'Wall Clock',
        rect: { left: '77%', top: '8%', width: '13.5%', height: '13.5%' },
        reason: 'A round clock has a curved circumference — 0 straight sides and 0 corners!',
      },
      {
        id: 'globe',
        label: 'Classroom Globe',
        rect: { left: '2.5%', top: '49%', width: '10.5%', height: '13%' },
        reason: 'A globe is a sphere/circle — it has no straight sides or 90° corners.',
      },
    ],
  },
  {
    title: "Scene 2: Sarah & Mike's Art Day",
    subtitle: 'Spot all 4 rectangles from the story! Avoid triangles and curved shapes.',
    image: '/assets/images/story/slide1.png',
    targets: [
      {
        id: 'bulletin',
        label: 'Bulletin Board',
        rect: { left: '0%', top: '16%', width: '39%', height: '44%' },
        detail: '180 cm × 110 cm • Large horizontal rectangle holding the Art Day poster!',
      },
      {
        id: 'frame',
        label: "Sarah's Picture Frame",
        rect: { left: '43%', top: '51%', width: '16.5%', height: '15.5%' },
        detail: '35 cm × 28 cm • The exact picture frame Mike & Sarah measured in the story!',
      },
      {
        id: 'art_window',
        label: 'Art Room Window',
        rect: { left: '69.5%', top: '18.5%', width: '30.5%', height: '26%' },
        detail: '150 cm × 120 cm • Multi-pane rectangle with opposite sides equal.',
      },
      {
        id: 'art_poster',
        label: 'Art Is Fun Poster',
        rect: { left: '57%', top: '18%', width: '10%', height: '12.5%' },
        detail: '30 cm × 40 cm • Vertical rectangular wall chart.',
      },
    ],
    distractors: [
      {
        id: 'bunting',
        label: 'Triangular Bunting',
        rect: { left: '35%', top: '2%', width: '18%', height: '14%' },
        reason: 'Bunting flags are triangles — 3 sides and 3 angles, not 4!',
      },
      {
        id: 'palette',
        label: 'Paint Palette',
        rect: { left: '66%', top: '88%', width: '13%', height: '10%' },
        reason: 'An artist palette has a curved organic outline — not a rectangle!',
      },
    ],
  },
];

function ClassroomSpotterStation({ onComplete, audioEnabled }) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [foundIds, setFoundIds] = useState([]);
  const [inspector, setInspector] = useState(null);
  const [wrongFlash, setWrongFlash] = useState(null);
  const timerRef = useRef(null);

  const scene = SPOTTER_SCENES[sceneIdx];

  useEffect(() => {
    const handle = narrate(simulateNarration('spotter'), audioEnabled);
    return () => {
      if (handle?.cancel) handle.cancel();
      stopNarration();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [audioEnabled]);

  const handleTargetClick = (target) => {
    if (foundIds.includes(target.id)) {
      setInspector({ type: 'correct', title: target.label, text: target.detail });
      return;
    }
    sounds.correct();
    const nextFound = [...foundIds, target.id];
    setFoundIds(nextFound);
    setWrongFlash(null);
    setInspector({ type: 'correct', title: `✅ ${target.label}`, text: target.detail });

    if (nextFound.length === scene.targets.length) {
      timerRef.current = setTimeout(() => {
        if (sceneIdx < SPOTTER_SCENES.length - 1) {
          setSceneIdx((s) => s + 1);
          setFoundIds([]);
          setInspector(null);
          setWrongFlash(null);
        } else {
          onComplete();
        }
      }, 1500);
    }
  };

  const handleDistractorClick = (dist) => {
    sounds.wrong();
    setWrongFlash(dist.id);
    setInspector({ type: 'wrong', title: `❌ ${dist.label}`, text: dist.reason });
    setTimeout(() => setWrongFlash((prev) => (prev === dist.id ? null : prev)), 900);
  };

  return (
    <div className="sim-station-wrap">
      <div className="simulate-header">
        <div className="simulate-label">🔍 Station 2: {scene.title}</div>
        <div className="simulate-sublabel">
          {scene.subtitle} ({sceneIdx + 1}/{SPOTTER_SCENES.length})
        </div>
      </div>

      <div className="progress-dots" style={{ marginBottom: 12 }}>
        {SPOTTER_SCENES.map((_, i) => (
          <div
            key={i}
            className={`progress-dot ${i < sceneIdx ? 'completed' : i === sceneIdx ? 'active' : ''}`}
          />
        ))}
      </div>

      <div className="sim-spotter-layout">
        {/* 1:1 Square Image Container so percentage coordinates match exact pixels */}
        <div className="sim-spotter-canvas">
          <img
            src={scene.image}
            alt={scene.title}
            className="sim-spotter-img"
            draggable={false}
          />

          {/* Distractor hotspots */}
          {scene.distractors.map((dist) => (
            <button
              key={dist.id}
              type="button"
              aria-label={dist.label}
              onClick={() => handleDistractorClick(dist)}
              className={`sim-hotspot ${wrongFlash === dist.id ? 'wrong-flash' : ''}`}
              style={dist.rect}
            />
          ))}

          {/* Target rectangle hotspots */}
          {scene.targets.map((target) => {
            const isFound = foundIds.includes(target.id);
            return (
              <button
                key={target.id}
                type="button"
                aria-label={target.label}
                onClick={() => handleTargetClick(target)}
                className={`sim-hotspot ${isFound ? 'found' : ''}`}
                style={target.rect}
              >
                {isFound && <span className="sim-hotspot-badge">✓ {target.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Checklist & Inspector Panel */}
        <div className="sim-inspector-panel">
          <div className="sim-telemetry-title">
            📋 Rectangles Found: {foundIds.length} / {scene.targets.length}
          </div>

          <div className="sim-checklist">
            {scene.targets.map((t) => {
              const done = foundIds.includes(t.id);
              return (
                <div key={t.id} className={`sim-check-item ${done ? 'done' : ''}`}>
                  <span>{done ? '✅' : '⬜'}</span>
                  <span>{t.label}</span>
                </div>
              );
            })}
          </div>

          {inspector ? (
            <div className={`sim-inspector-card ${inspector.type}`}>
              <div className="sim-inspector-title">{inspector.title}</div>
              <div className="sim-inspector-text">{inspector.text}</div>
            </div>
          ) : (
            <div className="sim-inspector-card neutral">
              <div className="sim-inspector-title">🔎 Shape Inspector</div>
              <div className="sim-inspector-text">
                Click any object in the classroom image to inspect its sides, angles, and dimensions!
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Station 3: Real-World Framing & Geometry Lab (Grade 7) ───
function FramingLabStation({ onComplete, audioEnabled }) {
  const [round, setRound] = useState(0);
  const [subStep, setSubStep] = useState(0); // For round 0 (two-part question)
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('idle');
  const [windowAngle, setWindowAngle] = useState(74); // Round 1 interactive angle slider
  const timerRef = useRef(null);

  useEffect(() => {
    const handle = narrate(simulateNarration('properties'), audioEnabled);
    return () => {
      if (handle?.cancel) handle.cancel();
      stopNarration();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [audioEnabled]);

  const advanceRound = () => {
    timerRef.current = setTimeout(() => {
      setSelected(null);
      setStatus('idle');
      setSubStep(0);
      if (round >= 2) onComplete();
      else setRound((r) => r + 1);
    }, 1200);
  };

  const handleOptionSelect = (opt, correctVal) => {
    if (status !== 'idle') return;
    setSelected(opt);
    const isCorrect = opt === correctVal;
    setStatus(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) {
      sounds.correct();
      if (round === 0 && subStep === 0) {
        timerRef.current = setTimeout(() => {
          setSelected(null);
          setStatus('idle');
          setSubStep(1);
        }, 1000);
      } else {
        advanceRound();
      }
    } else {
      sounds.wrong();
      timerRef.current = setTimeout(() => {
        setSelected(null);
        setStatus('idle');
      }, 1000);
    }
  };

  // Round 1 (Squaring the Window) Law of Cosines calculation
  const W = 120;
  const H = 80;
  const rad = (windowAngle * Math.PI) / 180;
  const d1 = Math.sqrt(W * W + H * H - 2 * W * H * Math.cos(rad));
  const d2 = Math.sqrt(W * W + H * H + 2 * W * H * Math.cos(rad));
  const isSquared = windowAngle === 90;

  // Parallelogram skew offset for SVG
  const skewX = Math.cos(rad) * 70;
  const baseLeft = 75;
  const baseTop = 45;
  const rectW = 150;
  const rectH = 95;
  const pTL = { x: baseLeft + skewX, y: baseTop };
  const pTR = { x: baseLeft + rectW + skewX, y: baseTop };
  const pBR = { x: baseLeft + rectW, y: baseTop + rectH };
  const pBL = { x: baseLeft, y: baseTop + rectH };

  const handleLockWindow = () => {
    if (status !== 'idle') return;
    if (isSquared) {
      setStatus('correct');
      sounds.correct();
      advanceRound();
    } else {
      setStatus('wrong');
      sounds.wrong();
      timerRef.current = setTimeout(() => setStatus('idle'), 900);
    }
  };

  return (
    <div className="sim-station-wrap">
      <div className="simulate-header">
        <div className="simulate-label">📐 Station 3: Real-World Framing Lab</div>
        <div className="simulate-sublabel">
          Solve Grade 7 Art Day geometry challenges • Challenge {round + 1}/3
        </div>
      </div>

      <div className="progress-dots" style={{ marginBottom: 12 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`progress-dot ${i < round ? 'completed' : i === round ? 'active' : ''}`}
          />
        ))}
      </div>

      {/* Round 0: Wooden Picture Frame Missing Side & Perimeter */}
      {round === 0 && (
        <div className="question-card" style={{ maxWidth: 580 }}>
          <div className="sim-challenge-title" style={{ marginBottom: 8 }}>
            🖼️ Challenge 1: Mike&apos;s Wooden Picture Frame
          </div>

          <svg viewBox="0 0 320 180" style={{ width: '100%', maxWidth: 320, margin: '8px auto', display: 'block' }}>
            <rect x="65" y="32" width="190" height="116" rx="4" fill="rgba(255,193,7,0.12)" stroke="#ffc107" strokeWidth="6" />
            <rect x="75" y="42" width="170" height="96" fill="rgba(99,102,241,0.18)" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
            {/* Right-angle markers */}
            <polyline points="75,54 87,54 87,42" fill="none" stroke="#81c784" strokeWidth="2" />
            <polyline points="233,42 233,54 245,54" fill="none" stroke="#81c784" strokeWidth="2" />
            {/* Dimension labels */}
            <text x="160" y="22" textAnchor="middle" fill="#ffc107" fontSize="13" fontWeight="700">45 cm</text>
            <text x="160" y="168" textAnchor="middle" fill="#ffc107" fontSize="13" fontWeight="700">45 cm</text>
            <text x="278" y="95" textAnchor="middle" fill="#81c784" fontSize="13" fontWeight="700">30 cm</text>
            <text x="36" y="95" textAnchor="middle" fill={subStep === 1 ? '#81c784' : '#ff7043'} fontSize="14" fontWeight="700">
              {subStep === 1 ? '30 cm' : '? cm'}
            </text>
          </svg>

          {subStep === 0 ? (
            <>
              <p className="question-text" style={{ fontSize: '1.15rem', margin: '10px 0 16px' }}>
                Part A: Opposite sides of a rectangle are equal. What must the <strong>Left side</strong> be?
              </p>
              <div className="options-grid">
                {['15 cm', '30 cm', '45 cm', '60 cm'].map((opt) => (
                  <button
                    key={opt}
                    className={`option-btn ${selected === opt ? (status === 'correct' ? 'correct' : 'wrong') : ''
                      }`}
                    onClick={() => handleOptionSelect(opt, '30 cm')}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="question-text" style={{ fontSize: '1.15rem', margin: '10px 0 16px' }}>
                Part B: How much total wooden trim (<strong>Perimeter</strong>) is needed for all 4 sides?
              </p>
              <div className="options-grid">
                {['75 cm', '120 cm', '150 cm', '1,350 cm'].map((opt) => (
                  <button
                    key={opt}
                    className={`option-btn ${selected === opt ? (status === 'correct' ? 'correct' : 'wrong') : ''
                      }`}
                    onClick={() => handleOptionSelect(opt, '150 cm')}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Round 1: Interactive Carpenter's Square — Diagonals & 90° Corners */}
      {round === 1 && (
        <div className="question-card" style={{ maxWidth: 600 }}>
          <div className="sim-challenge-title" style={{ marginBottom: 6 }}>
            🪟 Challenge 2: Square the Wobbly Window Frame!
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 12 }}>
            This 120 cm × 80 cm window has equal opposite sides, <strong>but</strong> it is tilted like a parallelogram!
            Drag the corner angle slider until both diagonals are equal and the corners hit <strong>90°</strong>.
          </p>

          <svg viewBox="0 0 320 185" style={{ width: '100%', maxWidth: 340, margin: '0 auto 12px', display: 'block', background: 'rgba(0,0,0,0.2)', borderRadius: 12 }}>
            <polygon
              points={`${pTL.x},${pTL.y} ${pTR.x},${pTR.y} ${pBR.x},${pBR.y} ${pBL.x},${pBL.y}`}
              fill={isSquared ? 'rgba(76,175,80,0.18)' : 'rgba(255,193,7,0.12)'}
              stroke={isSquared ? '#4caf50' : '#ffc107'}
              strokeWidth="4"
            />
            {/* Diagonals */}
            <line x1={pTL.x} y1={pTL.y} x2={pBR.x} y2={pBR.y} stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 4" />
            <line x1={pBL.x} y1={pBL.y} x2={pTR.x} y2={pTR.y} stroke="#f472b6" strokeWidth="2" strokeDasharray="5 4" />
            {/* Corner angle label */}
            <text x={pBL.x + 14} y={pBL.y - 10} fill={isSquared ? '#81c784' : '#ff7043'} fontSize="12" fontWeight="700">
              {windowAngle}°
            </text>
            <text x={(pTL.x + pTR.x) / 2} y={pTL.y - 10} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="600">
              120 cm
            </text>
            <text x={pBR.x + 26} y={(pTR.y + pBR.y) / 2} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="600">
              80 cm
            </text>
          </svg>

          <div className="sim-diagonal-readout">
            <span style={{ color: '#38bdf8' }}>Diagonal 1: <strong>{d1.toFixed(1)} cm</strong></span>
            <span style={{ color: '#f472b6' }}>Diagonal 2: <strong>{d2.toFixed(1)} cm</strong></span>
            <span style={{ color: isSquared ? 'var(--green-light)' : 'var(--coral)', fontWeight: 700 }}>
              {isSquared ? '✅ Diagonals Equal = True Rectangle!' : '❌ Diagonals Unequal = Parallelogram'}
            </span>
          </div>

          <div style={{ margin: '14px 0' }}>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
              Corner Angle: <span style={{ color: 'var(--gold)' }}>{windowAngle}°</span>
            </label>
            <input
              type="range"
              min="70"
              max="110"
              value={windowAngle}
              onChange={(e) => setWindowAngle(Number(e.target.value))}
              style={{ width: '100%', maxWidth: 320, accentColor: isSquared ? '#4caf50' : '#ffc107' }}
            />
          </div>

          <button
            className={`btn btn-sm ${isSquared ? 'btn-green' : 'btn-primary'}`}
            onClick={handleLockWindow}
          >
            {isSquared ? '✓ Lock 90° Window Frame!' : 'Check Frame'}
          </button>
          {status === 'wrong' && (
            <p style={{ color: 'var(--red-light)', marginTop: 8, fontSize: '0.9rem' }}>
              Not 90° yet — adjust the slider until Diagonal 1 equals Diagonal 2!
            </p>
          )}
        </div>
      )}

      {/* Round 2: Banner Perimeter -> Height & Area */}
      {round === 2 && (
        <div className="question-card" style={{ maxWidth: 600 }}>
          <div className="sim-challenge-title" style={{ marginBottom: 8 }}>
            🎨 Challenge 3: Art Day Banner on the Whiteboard
          </div>

          <svg viewBox="0 0 320 170" style={{ width: '100%', maxWidth: 340, margin: '6px auto 12px', display: 'block' }}>
            {/* Whiteboard */}
            <rect x="20" y="15" width="280" height="140" rx="6" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.35)" strokeWidth="3" />
            <text x="160" y="32" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10">
              Whiteboard (240 cm × 120 cm)
            </text>
            {/* Banner */}
            <rect x="72" y="50" width="176" height="70" rx="4" fill="rgba(255,193,7,0.2)" stroke="#ffc107" strokeWidth="3" />
            <text x="160" y="82" textAnchor="middle" fill="#ffc107" fontSize="12" fontWeight="700">
              ART DAY BANNER
            </text>
            <text x="160" y="99" textAnchor="middle" fill="#fff" fontSize="11">
              Width = 150 cm | Perimeter = 420 cm
            </text>
            <text x="266" y="88" textAnchor="middle" fill="#ff7043" fontSize="12" fontWeight="700">
              H = ?
            </text>
          </svg>

          <p className="question-text" style={{ fontSize: '1.1rem', margin: '8px 0 16px' }}>
            Given <strong>Perimeter = 420 cm</strong> and <strong>Width = 150 cm</strong>, what is the banner&apos;s <strong>Height (H)</strong> and <strong>Area</strong>?
          </p>

          <div className="options-grid">
            {[
              'H = 60 cm, Area = 9,000 cm²',
              'H = 120 cm, Area = 18,000 cm²',
              'H = 90 cm, Area = 13,500 cm²',
              'H = 45 cm, Area = 6,750 cm²',
            ].map((opt) => (
              <button
                key={opt}
                className={`option-btn ${selected === opt ? (status === 'correct' ? 'correct' : 'wrong') : ''
                  }`}
                style={{ fontSize: '0.98rem', padding: '14px 10px' }}
                onClick={() => handleOptionSelect(opt, 'H = 60 cm, Area = 9,000 cm²')}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main SimulatePhase ───
export default function SimulatePhase({ onComplete, audioEnabled }) {
  const [station, setStation] = useState(0);

  const stations = [
    { label: 'Blueprint', icon: '🔨' },
    { label: 'Classroom', icon: '🔍' },
    { label: 'Framing Lab', icon: '📐' },
  ];

  const handleStationComplete = () => {
    if (station < stations.length - 1) setStation((s) => s + 1);
    else onComplete();
  };

  return (
    <div className="simulate-phase">
      {/* Station progress / switcher */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        {stations.map((s, i) => (
          <button
            key={i}
            type="button"
            className="simulate-dot-wrapper"
            onClick={() => {
              if (i !== station) {
                stopNarration();
                setStation(i);
              }
            }}
            title={`Switch to ${s.label}`}
          >
            <div
              className={`journey-step-dot ${i < station ? 'completed' : ''}`}
              style={
                i === station
                  ? {
                    background: 'var(--gold)',
                    borderColor: 'var(--gold)',
                    color: '#1a1a2e',
                    boxShadow: '0 0 12px rgba(255,193,7,0.4)',
                  }
                  : i < station
                    ? { background: 'var(--green)', borderColor: 'var(--green)', color: 'white' }
                    : {}
              }
            >
              {i < station ? '✓' : s.icon}
            </div>
            <span
              className="simulate-dot-label"
              style={{
                color:
                  i === station
                    ? 'var(--gold)'
                    : i < station
                      ? 'var(--green-light)'
                      : 'var(--text-muted)',
                fontWeight: 600,
              }}
            >
              {s.label}
            </span>
          </button>
        ))}
      </div>

      {station === 0 && (
        <BlueprintDesignerStation onComplete={handleStationComplete} audioEnabled={audioEnabled} />
      )}
      {station === 1 && (
        <ClassroomSpotterStation onComplete={handleStationComplete} audioEnabled={audioEnabled} />
      )}
      {station === 2 && (
        <FramingLabStation onComplete={handleStationComplete} audioEnabled={audioEnabled} />
      )}
    </div>
  );
}
