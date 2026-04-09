import * as XLSX from 'xlsx';
import { MappingConfig } from './types';

/**
 * Exports an array of transformed transaction objects to Excel buffer.
 * Uses the headers from the mapping config for column order.
 * @param data Array of objects with keys matching csvColumn from config
 * @param config MappingConfig containing headers
 * @returns Excel file as Buffer
 */
export function exportToExcel(
  data: Record<string, any>[],
  config: MappingConfig
): Uint8Array {
  const headers = config.headers.map(h => h.csvColumn);

  // Prepare data for XLSX: array of arrays
  const worksheetData = [
    headers, // Header row
    ...data.map(row => headers.map(header => row[header] ?? ''))
  ];

  // Create worksheet
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  // Create workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');

  // Write to Uint8Array for browser compatibility
  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
}
