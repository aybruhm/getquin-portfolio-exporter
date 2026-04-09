import { transform, Transaction, MappingConfig } from '../src';
import { computeField } from '../src/transformer/computeFields';

describe('transform', () => {
  const sampleTransaction: Transaction = {
    id: 1950379272,
    description: '',
    is_price_estimated: false,
    is_timestamp_estimated: false,
    isin: 'US8288061091',
    price: 174.32196,
    security_name: 'Simon Property Group',
    source: 'USER',
    costs: 10,
    taxes: 2.5,
    timestamp: '2024-09-28T08:32:00Z',
    transaction_type: 'BUYING',
    units: 0.651584,
    dashboard: 1805699,
    destination: {
      address: '',
      __typename: 'BlockchainDestination',
    },
    costs_currency: 'NGN',
    price_currency: 'USD',
    taxes_currency: 'NGN',
    instrument: {
      category: 'stock',
      logo: 'https://static.getquin.com/logos_v2/light/US8288061091.png',
      logo_dark: 'https://static.getquin.com/logos_v2/dark/US8288061091.png',
      name: 'Simon Property Group REIT',
      short_name: 'Simon Property Group',
      symbol: 'US8288061091',
      ticker: 'SPG',
      primary_slug: 'simon-property-group',
      __typename: 'Instrument',
    },
    __typename: 'Transaction',
  };

  it('should transform transactions according to mapping config', () => {
    const config: MappingConfig = {
      platform: 'test',
      headers: [
        {
          csvColumn: 'Date',
          getquinPath: 'timestamp',
          transform: ['toDate', 'formatDate'],
        },
        {
          csvColumn: 'Symbol',
          getquinPath: 'instrument.ticker',
        },
        {
          csvColumn: 'Quantity',
          getquinPath: 'units',
        },
        {
          csvColumn: 'Price',
          getquinPath: 'price',
        },
        {
          csvColumn: 'Type',
          getquinPath: 'transaction_type',
          transform: 'uppercase',
        },
        {
          csvColumn: 'Total',
          compute: '(units * price) + costs',
        },
      ],
    };

    const result = transform([sampleTransaction], config);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      Date: '2024-09-28',
      Symbol: 'SPG',
      Quantity: 0.651584,
      Price: 174.32196,
      Type: 'BUYING',
      Total: 123.58539998464, // 0.651584 * 174.32196 + 10
    });
  });

  it('should handle default values for missing fields', () => {
    const config: MappingConfig = {
      platform: 'test',
      headers: [
        {
          csvColumn: 'Symbol',
          getquinPath: 'nonexistent.field',
          default: 'N/A',
        },
      ],
    };

    const result = transform([sampleTransaction], config);
    expect(result[0].Symbol).toBe('N/A');
  });

  it('should handle multiple transforms', () => {
    const config: MappingConfig = {
      platform: 'test',
      headers: [
        {
          csvColumn: 'Type',
          getquinPath: 'transaction_type',
          transform: ['lowercase', 'uppercase'],
        },
      ],
    };

    const result = transform([sampleTransaction], config);
    expect(result[0].Type).toBe('BUYING');
  });

  it('should handle empty transaction array', () => {
    const config: MappingConfig = {
      platform: 'test',
      headers: [
        {
          csvColumn: 'Date',
          getquinPath: 'timestamp',
        },
      ],
    };

    const result = transform([], config);
    expect(result).toEqual([]);
  });
});

describe('computeField - Safe Expression Evaluation', () => {
  const transaction: Transaction = {
    id: 1,
    description: '',
    is_price_estimated: false,
    is_timestamp_estimated: false,
    isin: '',
    price: 100,
    security_name: 'Test',
    source: 'USER',
    costs: 10,
    taxes: 2,
    timestamp: '2024-01-01T00:00:00Z',
    transaction_type: 'BUYING',
    units: 5,
    dashboard: 1,
    destination: { address: '', __typename: 'BlockchainDestination' },
    costs_currency: 'USD',
    price_currency: 'USD',
    taxes_currency: 'USD',
    instrument: {
      category: 'stock',
      logo: '',
      logo_dark: '',
      name: 'Test',
      short_name: 'Test',
      symbol: 'TEST',
      ticker: 'TEST',
      primary_slug: 'test',
      __typename: 'Instrument',
    },
    __typename: 'Transaction',
  };

  describe('Basic Arithmetic', () => {
    it('should handle simple multiplication', () => {
      const result = computeField('units * price', transaction);
      expect(result).toBe(500); // 5 * 100
    });

    it('should handle addition', () => {
      const result = computeField('price + costs', transaction);
      expect(result).toBe(110); // 100 + 10
    });

    it('should handle subtraction', () => {
      const result = computeField('price - costs', transaction);
      expect(result).toBe(90); // 100 - 10
    });

    it('should handle division', () => {
      const result = computeField('price / units', transaction);
      expect(result).toBe(20); // 100 / 5
    });

    it('should handle complex expressions with precedence', () => {
      const result = computeField('units * price + costs', transaction);
      expect(result).toBe(510); // (5 * 100) + 10
    });

    it('should handle expressions with parentheses', () => {
      const result = computeField('(units * price) + costs', transaction);
      expect(result).toBe(510); // (5 * 100) + 10
    });

    it('should handle nested parentheses', () => {
      const result = computeField('((units * price) + costs)', transaction);
      expect(result).toBe(510);
    });

    it('should handle unary negation', () => {
      const result = computeField('-costs', transaction);
      expect(result).toBe(-10);
    });

    it('should handle multiple operations in sequence', () => {
      const result = computeField('units * price + costs + taxes', transaction);
      expect(result).toBe(512); // (5 * 100) + 10 + 2
    });
  });

  describe('Error Handling', () => {
    it('should return undefined for division by zero', () => {
      const result = computeField('price / 0', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for invalid field names', () => {
      const result = computeField('units * invalid_field', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for injection attempts', () => {
      // Attempt to use function constructor
      const result = computeField('units; console.log("hack")', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for property access injection', () => {
      // Attempt to access arbitrary properties
      const result = computeField('transaction.instrument.ticker', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for unbalanced parentheses', () => {
      const result = computeField('(units * price', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for unexpected characters', () => {
      const result = computeField('units + @price', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for empty formula', () => {
      const result = computeField('', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for whitespace-only formula', () => {
      const result = computeField('   ', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for syntax errors', () => {
      const result = computeField('units + + price', transaction);
      expect(result).toBeUndefined();
    });

    it('should return undefined for functions calls', () => {
      const result = computeField('Math.max(units, price)', transaction);
      expect(result).toBeUndefined();
    });
  });

  describe('Whitelisted Fields', () => {
    it('should allow units field', () => {
      const result = computeField('units', transaction);
      expect(result).toBe(5);
    });

    it('should allow price field', () => {
      const result = computeField('price', transaction);
      expect(result).toBe(100);
    });

    it('should allow costs field', () => {
      const result = computeField('costs', transaction);
      expect(result).toBe(10);
    });

    it('should allow taxes field', () => {
      const result = computeField('taxes', transaction);
      expect(result).toBe(2);
    });

    it('should not allow other fields', () => {
      const result = computeField('id', transaction);
      expect(result).toBeUndefined();
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero values', () => {
      const zeroTx = { ...transaction, costs: 0 };
      const result = computeField('costs', zeroTx);
      expect(result).toBe(0);
    });

    it('should handle negative values', () => {
      const negativeTx = { ...transaction, costs: -5 };
      const result = computeField('costs + units', negativeTx);
      expect(result).toBe(0); // -5 + 5
    });

    it('should handle decimal numbers', () => {
      const decimalTx = { ...transaction, units: 0.5, price: 123.45 };
      const result = computeField('units * price', decimalTx);
      expect(result).toBeCloseTo(61.725, 3);
    });

    it('should handle very large numbers', () => {
      const largeTx = { ...transaction, units: 1000000, price: 999999 };
      const result = computeField('units * price', largeTx);
      expect(result).toBe(999999000000);
    });

    it('should handle whitespace variations', () => {
      const result1 = computeField('units * price', transaction);
      const result2 = computeField('units*price', transaction);
      const result3 = computeField('units  *  price', transaction);
      expect(result1).toBe(result2);
      expect(result2).toBe(result3);
    });

    it('should handle real-world formula examples', () => {
      // Total cost with fees and taxes
      const result = computeField('(units * price) + costs + taxes', transaction);
      expect(result).toBe(512); // (5 * 100) + 10 + 2
    });

    it('should handle Infinity as invalid', () => {
      const result = computeField('units / 0', transaction);
      expect(result).toBeUndefined();
    });

    it('should handle NaN as invalid', () => {
      const result = computeField('0 / 0', transaction);
      expect(result).toBeUndefined();
    });
  });

  describe('Security - Injection Attempts', () => {
    it('should block constructor access', () => {
      const result = computeField('constructor.prototype', transaction);
      expect(result).toBeUndefined();
    });

    it('should block function calls', () => {
      const result = computeField('parseInt("5")', transaction);
      expect(result).toBeUndefined();
    });

    it('should block variable assignment', () => {
      const result = computeField('x = 5', transaction);
      expect(result).toBeUndefined();
    });

    it('should block array access', () => {
      const result = computeField('units[0]', transaction);
      expect(result).toBeUndefined();
    });

    it('should block object property chaining beyond whitelisted fields', () => {
      const result = computeField('transaction.constructor', transaction);
      expect(result).toBeUndefined();
    });

    it('should not allow hexadecimal injection', () => {
      const result = computeField('0x1000', transaction);
      expect(result).toBeUndefined();
    });

    it('should not allow scientific notation to bypass', () => {
      // Scientific notation could be exploited
      const result = computeField('1e3', transaction);
      expect(result).toBeUndefined();
    });
  });
});

describe('Transform Functions', () => {
  it('should apply uppercase transform', () => {
    const config: MappingConfig = {
      platform: 'test',
      headers: [
        {
          csvColumn: 'Type',
          getquinPath: 'transaction_type',
          transform: 'uppercase',
        },
      ],
    };

    const transaction: Transaction = {
      id: 1,
      description: '',
      is_price_estimated: false,
      is_timestamp_estimated: false,
      isin: '',
      price: 100,
      security_name: 'Test',
      source: 'USER',
      costs: 0,
      taxes: 0,
      timestamp: '2024-01-01T00:00:00Z',
      transaction_type: 'BUYING',
      units: 1,
      dashboard: 1,
      destination: { address: '', __typename: 'BlockchainDestination' },
      costs_currency: 'USD',
      price_currency: 'USD',
      taxes_currency: 'USD',
      instrument: {
        category: 'stock',
        logo: '',
        logo_dark: '',
        name: 'Test',
        short_name: 'Test',
        symbol: 'TEST',
        ticker: 'TEST',
        primary_slug: 'test',
        __typename: 'Instrument',
      },
      __typename: 'Transaction',
    };

    const result = transform([transaction], config);
    expect(result[0].Type).toBe('BUYING');
  });

  it('should apply lowercase transform', () => {
    const config: MappingConfig = {
      platform: 'test',
      headers: [
        {
          csvColumn: 'Type',
          getquinPath: 'transaction_type',
          transform: 'lowercase',
        },
      ],
    };

    const transaction: Transaction = {
      id: 1,
      description: '',
      is_price_estimated: false,
      is_timestamp_estimated: false,
      isin: '',
      price: 100,
      security_name: 'Test',
      source: 'USER',
      costs: 0,
      taxes: 0,
      timestamp: '2024-01-01T00:00:00Z',
      transaction_type: 'BUYING',
      units: 1,
      dashboard: 1,
      destination: { address: '', __typename: 'BlockchainDestination' },
      costs_currency: 'USD',
      price_currency: 'USD',
      taxes_currency: 'USD',
      instrument: {
        category: 'stock',
        logo: '',
        logo_dark: '',
        name: 'Test',
        short_name: 'Test',
        symbol: 'TEST',
        ticker: 'TEST',
        primary_slug: 'test',
        __typename: 'Instrument',
      },
      __typename: 'Transaction',
    };

    const result = transform([transaction], config);
    expect(result[0].Type).toBe('buying');
  });
});
