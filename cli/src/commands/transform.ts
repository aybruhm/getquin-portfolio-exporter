import { Command } from 'commander';
import { readFile, writeFile } from 'fs/promises';
import { transform, exportToCSV, MappingConfig, Transaction } from '@getquin/portfolio-exporter-core';
import chalk from 'chalk';

export const transformCommand = new Command('transform')
  .description('Transform Getquin JSON export to CSV or Excel')
  .argument('<input>', 'Path to Getquin JSON file')
  .argument('<mapping>', 'Path to mapping config JSON file')
  .option('-o, --output <file>', 'Output file path (default: output.csv or output.xlsx)')
  .option('-f, --format <format>', 'Output format: csv or excel (default: csv)')
  .action(async (input: string, mapping: string, options: { output?: string; format?: string }) => {
    try {
      // Read input JSON
      const inputData = await readFile(input, 'utf-8');
      const json = JSON.parse(inputData);

      // Extract transactions from the nested structure
      const transactions: Transaction[] = json.data?.transactions?.results || [];

      if (transactions.length === 0) {
        console.error(chalk.red('No transactions found in input file.'));
        process.exit(1);
      }

      // Read mapping config
      const mappingData = await readFile(mapping, 'utf-8');
      const config: MappingConfig = JSON.parse(mappingData);

      // Transform data
      const transformed = transform(transactions, config);

      const format = options.format || 'csv';
      let outputPath = options.output;
      let outputData: string | Buffer | Uint8Array;
      let encoding: BufferEncoding | undefined;

      if (format === 'excel') {
        const { exportToExcel } = await import('@getquin/portfolio-exporter-core');
        const excelData = exportToExcel(transformed, config);
        outputData = Buffer.from(excelData);
        outputPath = outputPath || 'output.xlsx';
        encoding = undefined; // Buffer
      } else {
        // Export to CSV
        const csv = exportToCSV(transformed, config);
        outputData = csv;
        outputPath = outputPath || 'output.csv';
        encoding = 'utf-8';
      }

      // Write output
      if (encoding) {
        await writeFile(outputPath, outputData, encoding);
      } else {
        await writeFile(outputPath, outputData);
      }

      console.log(chalk.green(`Successfully transformed ${transactions.length} transactions to ${outputPath}`));
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });
