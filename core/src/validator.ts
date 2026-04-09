import { z } from 'zod';
import { MappingConfig, ColumnMapping, FilterRule } from './types';

// Zod schema for ColumnMapping
const columnMappingSchema = z.object({
  csvColumn: z.string().min(1),
  getquinPath: z.string().optional(),
  compute: z.string().optional(),
  transform: z.union([z.string(), z.array(z.string())]).optional(),
  default: z.any().optional(),
});

// Zod schema for FilterRule
const filterRuleSchema = z.object({
  field: z.string().min(1),
  operator: z.enum(['eq', 'neq', 'gt', 'lt', 'gte', 'lte']),
  value: z.any(),
});

// Zod schema for MappingConfig
const mappingConfigSchema = z.object({
  platform: z.string().min(1),
  headers: z.array(columnMappingSchema).min(1),
  transformFunctions: z.record(z.any()).optional(),
  filters: z.array(filterRuleSchema).optional(),
});

/**
 * Validates a MappingConfig against the schema.
 * @param config The config to validate
 * @returns Validation result with errors if any
 */
export function validateMappingConfig(config: any): { success: boolean; errors?: string[] } {
  const result = mappingConfigSchema.safeParse(config);
  if (result.success) {
    return { success: true };
  } else {
    const errors = result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
    return { success: false, errors };
  }
}

/**
 * Checks for circular references in computed fields.
 * Basic check: ensures no computed field references itself or creates cycles.
 * @param config The MappingConfig
 * @returns Array of error messages
 */
export function checkCircularReferences(config: MappingConfig): string[] {
  const errors: string[] = [];
  const computedFields = config.headers.filter(h => h.compute);

  for (const header of computedFields) {
    if (header.compute!.includes(header.csvColumn)) {
      errors.push(`Circular reference in computed field '${header.csvColumn}': references itself.`);
    }
    // More advanced cycle detection could be added here if needed
  }

  return errors;
}

/**
 * Verifies that all required columns are present (basic check for non-empty headers).
 * @param config The MappingConfig
 * @returns Array of error messages
 */
export function verifyRequiredColumns(config: MappingConfig): string[] {
  const errors: string[] = [];
  if (config.headers.length === 0) {
    errors.push('No headers defined in mapping config.');
  }
  // Add more checks as needed, e.g., ensure certain fields are mapped
  return errors;
}

/**
 * Suggests fixes for common errors in MappingConfig.
 * @param config The MappingConfig
 * @returns Array of suggestions
 */
export function suggestFixes(config: MappingConfig): string[] {
  const suggestions: string[] = [];
  const validation = validateMappingConfig(config);
  if (!validation.success) {
    suggestions.push('Fix schema errors: ' + validation.errors!.join(', '));
  }
  const circular = checkCircularReferences(config);
  if (circular.length > 0) {
    suggestions.push('Remove circular references in computed fields.');
  }
  const required = verifyRequiredColumns(config);
  if (required.length > 0) {
    suggestions.push('Add required columns to headers.');
  }
  return suggestions;
}

/**
 * Comprehensive validation of MappingConfig.
 * @param config The MappingConfig
 * @returns Object with success and all errors/suggestions
 */
export function validateConfig(config: MappingConfig): {
  success: boolean;
  schemaErrors?: string[];
  circularErrors?: string[];
  requiredErrors?: string[];
  suggestions?: string[];
} {
  const schema = validateMappingConfig(config);
  const circular = checkCircularReferences(config);
  const required = verifyRequiredColumns(config);
  const suggestions = suggestFixes(config);

  const success = schema.success && circular.length === 0 && required.length === 0;

  return {
    success,
    schemaErrors: schema.errors,
    circularErrors: circular,
    requiredErrors: required,
    suggestions,
  };
}
