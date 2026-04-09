export interface Transaction {
  id: number;
  description: string;
  is_price_estimated: boolean;
  is_timestamp_estimated: boolean;
  isin: string;
  price: number;
  security_name: string;
  source: string;
  costs: number;
  taxes: number;
  timestamp: string;
  transaction_type: 'BUYING' | 'SELLING' | 'DIVIDEND' | 'SPLIT';
  units: number;
  dashboard: number;
  destination: {
    address: string;
    __typename: string;
  };
  costs_currency: string;
  price_currency: string;
  taxes_currency: string;
  instrument: {
    category: string;
    logo: string;
    logo_dark: string;
    name: string;
    short_name: string;
    symbol: string;
    ticker: string;
    primary_slug: string;
    __typename: string;
  };
  __typename: string;
}
