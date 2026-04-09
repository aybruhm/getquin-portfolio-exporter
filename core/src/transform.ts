import { Transaction, MappingConfig, FilterRule } from './types';
import { getNestedValue } from './transformer/fieldMapper';
import { computeField } from './transformer/computeFields';
import { applyTransform } from './transformer/transformFunctions';

/**
 * Applies a filter rule to a transaction.
 * @param tx The transaction
 * @param filter The filter rule
 * @returns True if the transaction passes the filter
 */
function applyFilter(tx: Transaction, filter: FilterRule): boolean {
  const value = getNestedValue(tx, filter.field);
  const filterValue = filter.value;

  switch (filter.operator) {
    case 'eq':
      return value === filterValue;
    case 'neq':
      return value !== filterValue;
    case 'gt':
      return typeof value === 'number' && typeof filterValue === 'number' && value > filterValue;
    case 'lt':
      return typeof value === 'number' && typeof filterValue === 'number' && value < filterValue;
    case 'gte':
      return typeof value === 'number' && typeof filterValue === 'number' && value >= filterValue;
    case 'lte':
      return typeof value === 'number' && typeof filterValue === 'number' && value <= filterValue;
    default:
      return true; // Unknown operator, pass
  }
}

/**
 * Transforms an array of transactions into an array of objects ready for CSV export.
 * Applies filters, extracts/computes fields, and applies transforms.
 * @param transactions Array of Transaction objects
 * @param config MappingConfig defining the transformation
 * @returns Array of transformed objects
 */
export function transform(transactions: Transaction[], config: MappingConfig): Record<string, any>[] {
  // Apply filters
  let filteredTransactions = transactions;
  if (config.filters && config.filters.length > 0) {
    filteredTransactions = transactions.filter(tx =>
      config.filters!.every(filter => applyFilter(tx, filter))
    );
  }

  // Transform each transaction
  return filteredTransactions.map(tx => {
    const row: Record<string, any> = {};

    for (const header of config.headers) {
      let value: any;

      if (header.getquinPath) {
        value = getNestedValue(tx, header.getquinPath);
        // Use default if value is undefined
        if (value === undefined && header.default !== undefined) {
          value = header.default;
        }
      } else if (header.compute) {
        value = computeField(header.compute, tx);
        // Use default if compute failed (returned undefined)
        if (value === undefined && header.default !== undefined) {
          value = header.default;
        }
      } else {
        value = header.default;
      }

      if (header.transform && value !== undefined) {
        value = applyTransform(value, header.transform);
      }

      row[header.csvColumn] = value;
    }

    return row;
  });
}
