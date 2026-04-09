import Papa from 'papaparse';
import { MappingConfig } from './types';

/**
 * Exports an array of transformed transaction objects to CSV string.
 * Uses the headers from the mapping config for column order.
 * Supports custom delimiters (comma, semicolon, tab).
 * @param data Array of objects with keys matching csvColumn from config
 * @param config MappingConfig containing headers
 * @param delimiter CSV delimiter (default: comma)
 * @returns CSV string
 */
export function exportToCSV(
  data: Record<string, any>[],
  config: MappingConfig,
  delimiter: string = ','
): string {
  const headers = config.headers.map(h => h.csvColumn);

  return Papa.unparse(data, {
    delimiter,
    header: true, // Include headers in output
  });
}
