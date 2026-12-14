const token = v => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(v);
export function questionRef(qualificationId, materialId, questionId) {
  if (!token(qualificationId) || !token(materialId) || typeof questionId !== 'string' || !questionId.trim() || questionId.length > 256 || /[\u0000-\u001f\u007f]/.test(questionId)) throw new TypeError('Invalid question reference');
  return Object.freeze({qualificationId, materialId, questionId});
}
export function questionKey(ref) {
  const r = questionRef(ref?.qualificationId, ref?.materialId, ref?.questionId);
  return JSON.stringify([r.qualificationId, r.materialId, r.questionId]);
}
