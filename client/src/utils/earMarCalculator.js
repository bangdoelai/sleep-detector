export const LEFT_EYE_IDX = [33, 160, 158, 133, 153, 144];
export const RIGHT_EYE_IDX = [362, 385, 387, 263, 373, 380];
export const MOUTH_IDX = { top: 13, bottom: 14, left: 78, right: 308 };
export const HEAD_IDX = { forehead: 10, nose: 1, chin: 152 };

function dist(a, b) {
  if (!a || !b) return 0;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Menghitung Eye Aspect Ratio (EAR) dari 6 landmark mata.
 */
export function computeEAR(landmarks, idx) {
  if (!landmarks || landmarks.length < 400) return 0;
  const p1 = landmarks[idx[0]];
  const p2 = landmarks[idx[1]];
  const p3 = landmarks[idx[2]];
  const p4 = landmarks[idx[3]];
  const p5 = landmarks[idx[4]];
  const p6 = landmarks[idx[5]];

  const horizontal = dist(p1, p4);
  if (horizontal === 0) return 0;

  const vertical = dist(p2, p6) + dist(p3, p5);
  return vertical / (2 * horizontal);
}

export function computeAverageEAR(landmarks) {
  const left = computeEAR(landmarks, LEFT_EYE_IDX);
  const right = computeEAR(landmarks, RIGHT_EYE_IDX);
  return (left + right) / 2;
}

/**
 * Menghitung Mouth Aspect Ratio (MAR) untuk deteksi menguap.
 */
export function computeMAR(landmarks) {
  if (!landmarks || landmarks.length < 400) return 0;
  const vertical = dist(landmarks[MOUTH_IDX.top], landmarks[MOUTH_IDX.bottom]);
  const horizontal = dist(landmarks[MOUTH_IDX.left], landmarks[MOUTH_IDX.right]);
  if (horizontal === 0) return 0;
  return vertical / horizontal;
}

/**
 * Rasio posisi vertikal hidung relatif terhadap dahi-dagu.
 * Nilai meningkat signifikan saat kepala menunduk (head nod).
 */
export function computeHeadPitchRatio(landmarks) {
  if (!landmarks || landmarks.length < 200) return 0.5;
  const forehead = landmarks[HEAD_IDX.forehead];
  const nose = landmarks[HEAD_IDX.nose];
  const chin = landmarks[HEAD_IDX.chin];
  const faceHeight = Math.abs(chin.y - forehead.y);
  if (faceHeight < 0.01) return 0.5;
  return (nose.y - forehead.y) / faceHeight;
}
