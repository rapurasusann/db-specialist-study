export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
export function readStored(storage, key, validate = isRecord) {
  let raw;
  try { raw = storage.getItem(key); }
  catch { return {status:'unavailable'}; }
  if (raw === null) return {status:'missing'};
  try {
    const value = JSON.parse(raw);
    return validate(value) ? {status:'ok',value} : {status:'invalid'};
  } catch { return {status:'invalid'}; }
}
export function readRecordMap(storage,key) {
  return readStored(storage,key,value => isRecord(value) && Object.values(value).every(isRecord));
}
