// Sort 4 points in cyclic (counter-clockwise) order around their centroid
export function orderPolygonPoints(points) {
  if (!points || points.length < 3) return points || [];
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  return [...points].sort(
    (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
  );
}

// Compute detailed geometric metrics for 4 points (order-independent)
export function getRectangleMetrics(points, pxPerUnit = 40, cmPerUnit = 10) {
  if (!points || points.length !== 4) {
    return {
      isRect: false,
      isSquare: false,
      ordered: points || [],
      sideLengthsCm: [],
      anglesDeg: [],
      oppositeEqual: false,
      rightAngles: false,
      widthCm: 0,
      heightCm: 0,
      perimeterCm: 0,
      areaCm2: 0,
    };
  }

  const ordered = orderPolygonPoints(points);

  // Check for duplicate or near-duplicate points
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const dist = Math.hypot(ordered[i].x - ordered[j].x, ordered[i].y - ordered[j].y);
      if (dist < 4) {
        return {
          isRect: false, isSquare: false, ordered,
          sideLengthsCm: [0, 0, 0, 0], anglesDeg: [0, 0, 0, 0],
          oppositeEqual: false, rightAngles: false,
          widthCm: 0, heightCm: 0, perimeterCm: 0, areaCm2: 0,
        };
      }
    }
  }

  const vectors = ordered.map((p, i) => {
    const next = ordered[(i + 1) % 4];
    return { dx: next.x - p.x, dy: next.y - p.y };
  });

  const sideLengthsPx = vectors.map(v => Math.hypot(v.dx, v.dy));
  const sideLengthsCm = sideLengthsPx.map(px => Math.round((px / pxPerUnit) * cmPerUnit * 10) / 10);

  // Compute interior angles at each vertex
  const anglesDeg = ordered.map((_, i) => {
    const prevIdx = (i + 3) % 4;
    // Incoming vector reversed (from vertex i to vertex i-1) and outgoing vector (from vertex i to vertex i+1)
    const ux = -vectors[prevIdx].dx;
    const uy = -vectors[prevIdx].dy;
    const vx = vectors[i].dx;
    const vy = vectors[i].dy;
    const magU = Math.hypot(ux, uy);
    const magV = Math.hypot(vx, vy);
    if (magU === 0 || magV === 0) return 0;
    const cosTheta = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (magU * magV)));
    return Math.round((Math.acos(cosTheta) * 180) / Math.PI);
  });

  const tolerancePx = 8;
  const oppositeEqual =
    sideLengthsPx.every(len => len > 4) &&
    Math.abs(sideLengthsPx[0] - sideLengthsPx[2]) < tolerancePx &&
    Math.abs(sideLengthsPx[1] - sideLengthsPx[3]) < tolerancePx;

  const rightAngles = anglesDeg.every(deg => Math.abs(deg - 90) <= 5);
  const isRect = oppositeEqual && rightAngles;
  const isSquare = isRect && Math.abs(sideLengthsPx[0] - sideLengthsPx[1]) < tolerancePx;

  const widthCm = Math.round(Math.max(sideLengthsCm[0], sideLengthsCm[1]) * 10) / 10;
  const heightCm = Math.round(Math.min(sideLengthsCm[0], sideLengthsCm[1]) * 10) / 10;
  const perimeterCm = Math.round(sideLengthsCm.reduce((a, b) => a + b, 0) * 10) / 10;
  const areaCm2 = isRect ? Math.round(sideLengthsCm[0] * sideLengthsCm[1] * 10) / 10 : 0;

  return {
    isRect,
    isSquare,
    ordered,
    sideLengthsCm,
    anglesDeg,
    oppositeEqual,
    rightAngles,
    widthCm,
    heightCm,
    perimeterCm,
    areaCm2,
  };
}

// Check if 4 canvas points form a rectangle (order-independent)
export function isRectangle(points, tolerance = 15) {
  if (!points || points.length !== 4) return false;
  const ordered = orderPolygonPoints(points);

  const sides = ordered.map((p, i) => {
    const next = ordered[(i + 1) % 4];
    return Math.hypot(next.x - p.x, next.y - p.y);
  });

  if (sides.some(s => s < 4)) return false;

  const oppositesEqual =
    Math.abs(sides[0] - sides[2]) < tolerance &&
    Math.abs(sides[1] - sides[3]) < tolerance;

  const vectors = ordered.map((p, i) => {
    const next = ordered[(i + 1) % 4];
    return { dx: next.x - p.x, dy: next.y - p.y };
  });

  const rightAngles = vectors.every((v, i) => {
    const next = vectors[(i + 1) % 4];
    const len1 = Math.hypot(v.dx, v.dy);
    const len2 = Math.hypot(next.dx, next.dy);
    if (len1 === 0 || len2 === 0) return false;
    const dotProduct = (v.dx * next.dx + v.dy * next.dy) / (len1 * len2);
    return Math.abs(dotProduct) < 0.15;
  });

  return oppositesEqual && rightAngles;
}

// Rectangle shape definitions for rendering
export const SHAPES = {
  rectangle_wide:    { type: 'rect', w: 120, h: 60, isRectangle: true },
  rectangle_tall:    { type: 'rect', w: 60, h: 110, isRectangle: true },
  rectangle_small:   { type: 'rect', w: 70, h: 45, isRectangle: true },
  rectangle_square_ish: { type: 'rect', w: 80, h: 80, isRectangle: true },
  triangle:          { type: 'poly', points: [[50,0],[100,90],[0,90]], isRectangle: false },
  circle:            { type: 'circle', r: 45, isRectangle: false },
  star:              { type: 'star', points: 5, r: 45, isRectangle: false },
};
