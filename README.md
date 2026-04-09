# Getquin Portfolio Exporter

A toolkit that enables users to export their investment transaction history from Getquin and transform it into CSV or Excel formats compatible with any investment tracking platform (Portseido, Sharesight, Passfolio, Wealthfront, etc.).

> ⚠️ **Note**: This project is a public attempt at "vibe coding" - rapid iterative development based on a personal private PRD context. While functional, it may contain design decisions, architectural choices, or incomplete features that reflect the experimental nature of its creation. Use at your own discretion and refer to the documentation for current implementation status.

## Overview

Getquin Portfolio Exporter provides a command-line and UI tool to extract and transform your investment data:

- **CLI Tool** - Command-line interface for transforming exported JSON files into CSV or Excel
- **Shared Core Library** - Reusable transformation engine with support for custom mappings
- **Multiple Platform Mappings** - Pre-configured templates for Portseido, Sharesight, Passfolio, Wealthfront, and more

All processing is local on your device, no data is sent to external servers.

## Features

- **Flexible Transformation** - Custom mapping configurations for different platforms
- **Local Processing** - All data transformation happens on your device
- **Multiple Output Formats** - CSV and Excel with flexible delimiters
- **Extensible** - Add support for new platforms via mapping files
- **Type-Safe** - Built with TypeScript and Zod validation
- **Pre-configured Mappings** - Ready-to-use templates for Portseido, Sharesight, Passfolio, Wealthfront, and more
- **Platform-Specific Transforms** - Automatic conversion of transaction types and formats for target platforms

## Installation

### Prerequisites

- Node.js 18+ and npm
- For extension: Chrome or Firefox browser

### Install CLI Tool

```bash
# Clone the repository
git clone https://github.com/yourusername/getquin-portfolio-exporter.git
cd getquin-portfolio-exporter

# Install dependencies
npm install

# Build the project
npm run build

# Link CLI globally (optional)
cd cli && npm link
```

## Usage

### CLI Tool

#### Transform JSON to CSV or Excel

```bash
# Basic usage (CSV)
getquin-exporter transform input.json mappings/sample.json

# Specify output file
getquin-exporter transform input.json mappings/portseido.json -o portfolio.csv

# Export to Excel
getquin-exporter transform input.json mappings/portseido.json -f excel -o portfolio.xlsx
```

#### Input Format

The CLI expects a JSON file exported from Getquin with this structure:

```json
{
  "data": {
    "transactions": {
      "count": 269,
      "results": [
        {
          "id": 123456,
          "timestamp": "2024-09-28T08:32:00Z",
          "transaction_type": "BUYING",
          "units": 0.651584,
          "price": 174.32196,
          "security_name": "Simon Property Group",
          "instrument": {
            "ticker": "SPG",
            "category": "stock"
          }
        }
      ]
    }
  }
}
```

#### Available Mappings

- `mappings/sample.json` - Basic CSV format
- `mappings/portseido.json` - Portseido format (XLSX compatible)
- `mappings/sharesight.json` - Sharesight format
- `mappings/passfolio.json` - Passfolio format
- `mappings/wealthfront.json` - Wealthfront format

### Creating Custom Mappings

Create a new JSON file in the `mappings/` directory:

```json
{
  "platform": "MyPlatform",
  "headers": [
    {
      "csvColumn": "Date",
      "getquinPath": "timestamp",
      "transform": ["toDate", "formatDate"]
    },
    {
      "csvColumn": "Symbol",
      "getquinPath": "instrument.ticker"
    },
    {
      "csvColumn": "Quantity",
      "getquinPath": "units"
    },
    {
      "csvColumn": "Price",
      "getquinPath": "price"
    },
    {
      "csvColumn": "Type",
      "getquinPath": "transaction_type",
      "transform": "uppercase"
    },
    {
      "csvColumn": "Total Cost",
      "compute": "(units * price) + costs"
    }
  ]
}
```

#### Mapping Options

- `getquinPath`: Dot-notation path to extract from transaction object
- `compute`: Mathematical formula using transaction fields
- `transform`: Single transform or array of transforms
- `default`: Fallback value if field is missing

#### Available Transforms

- `uppercase` / `lowercase` - Convert text to uppercase or lowercase
- `capitalize` - Capitalize first letter, lowercase the rest
- `toNumber` / `toDate` - Parse strings to numbers or dates
- `formatDate` - Format dates as YYYY-MM-DD
- `trim` - Remove leading/trailing whitespace
- `portseido_action` - Map transaction types to Portseido format (e.g., BUYING → Buy)
- `replaceUnderscore` - Replace underscores with spaces

## Examples

### Export from Getquin

1. Open Getquin in your browser
2. Use browser DevTools (F12) → Network tab
3. Navigate to your portfolio/transactions
4. Find GraphQL requests containing transaction data
5. Copy the response JSON and save as `transactions.json`

### Transform for Portseido

```bash
# Export to CSV
getquin-exporter transform transactions.json mappings/portseido.json -o portseido-import.csv

# Export to Excel (recommended for direct import)
getquin-exporter transform transactions.json mappings/portseido.json -f excel -o portseido-import.xlsx
```

### Batch Processing

```bash
# Process multiple files to CSV
for file in *.json; do
  getquin-exporter transform "$file" mappings/sample.json -o "${file%.json}.csv"
done

# Process to Excel
for file in *.json; do
  getquin-exporter transform "$file" mappings/sample.json -f excel -o "${file%.json}.xlsx"
done
```

## Development

### Project Structure

```
getquin-portfolio-exporter/
├── core/                    # Shared transformation library
├── cli/                     # Command-line tool
├── mappings/                # Platform-specific mapping configurations
├── resources/               # Sample Getquin transaction exports
└── docs/                    # Documentation
```

### Building

```bash
# Build all components
npm run build

# Build specific component
cd core && npm run build
cd cli && npm run build
cd extension && npm run build
```

### Testing

```bash
# Run all tests
npm test

# Test specific component
cd core && npm test
```

### Adding New Platforms

1. Create mapping file in `mappings/`
2. Test with sample data
3. Add to documentation
4. Submit pull request

## Roadmap

- [x] CSV and Excel output support
- [x] Multiple platform mappings (Portseido, Sharesight, Passfolio, Wealthfront)
- [ ] Additional platform mappings
- [ ] GUI for mapping creation
- [ ] Web version for easier export capture
- [ ] Automated transaction deduplication
