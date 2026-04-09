export interface FilterRule {
  field: string;
  operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte';
  value: any;
}

export interface ColumnMapping {
  csvColumn: string;
  getquinPath?: string;           // e.g., "instrument.ticker"
  compute?: string;                // e.g., "(units * price) + costs"
  transform?: string | string[];   // e.g., "uppercase" or ["toDate", "formatDate"]
  default?: any;                    // Fallback value if field missing
}

export interface MappingConfig {
  platform: string;
  headers: ColumnMapping[];
  transformFunctions?: Record<string, any>;
  filters?: FilterRule[];
}
