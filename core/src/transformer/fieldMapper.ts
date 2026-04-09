/**
 * Extracts a nested value from an object using dot notation.
 * Handles missing fields gracefully by returning undefined.
 * @param obj The object to extract from
 * @param path The dot-separated path (e.g., "instrument.ticker")
 * @returns The value at the path or undefined if not found
 */
export function getNestedValue(obj: any, path: string): any {
  if (!obj || typeof obj !== 'object') {
    return undefined;
  }

  const keys = path.split('.');
  let current = obj;

  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }

  return current;
}
