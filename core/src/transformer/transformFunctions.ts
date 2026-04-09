/**
 * Built-in transform functions for data conversion.
 * Each function takes a value and returns the transformed value.
 * Supports chaining via arrays in ColumnMapping.
 */

export type TransformFunction = (value: any) => any;

export const transformFunctions: Record<string, TransformFunction> = {
  uppercase: (value: any) => typeof value === 'string' ? value.toUpperCase() : value,
  lowercase: (value: any) => typeof value === 'string' ? value.toLowerCase() : value,
  capitalize: (value: any) => {
    if (typeof value === 'string') {
      return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    }
    return value;
  },
  portseido_action: (value: any) => {
    if (typeof value !== 'string') return value;
    const mapping: Record<string, string> = {
      'BUYING': 'Buy',
      'SELLING': 'Sell',
      'BUY': 'Buy',
      'SELL': 'Sell',
      'DIVIDEND': 'Dividend',
      'TAXES': 'Taxes',
      'FEES': 'Fees',
      'INTEREST_INCOME': 'Interest income',
      'INTEREST_EXPENSE': 'Interest expense',
      'STOCK_DIVIDEND': 'Stock dividend',
    };
    return mapping[value.toUpperCase()] || value;
  },
  toNumber: (value: any) => {
    const num = parseFloat(value);
    return isNaN(num) ? value : num;
  },
  toDate: (value: any) => {
    if (typeof value === 'string') {
      const date = new Date(value);
      return isNaN(date.getTime()) ? value : date;
    }
    return value;
  },
  formatDate: (value: any) => {
    if (value instanceof Date) {
      return value.toISOString().split('T')[0]; // YYYY-MM-DD
    }
    return value;
  },
  replaceUnderscore: (value: any) => typeof value === 'string' ? value.replace(/_/g, ' ') : value,
  trim: (value: any) => typeof value === 'string' ? value.trim() : value,
};

/**
 * Applies a single transform or a chain of transforms to a value.
 * @param value The input value
 * @param transform The transform name or array of names
 * @returns The transformed value
 */
export function applyTransform(value: any, transform: string | string[]): any {
  let result = value;
  const transforms = Array.isArray(transform) ? transform : [transform];

  for (const t of transforms) {
    const func = transformFunctions[t];
    if (func) {
      result = func(result);
    }
  }

  return result;
}
