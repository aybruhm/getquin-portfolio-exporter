#!/usr/bin/env node

import { Command } from 'commander';
import { transformCommand } from './commands/transform';

const program = new Command();

program
  .name('getquin-exporter')
  .description('CLI tool for exporting Getquin portfolio data to CSV')
  .version('1.0.0');

program.addCommand(transformCommand);

program.parse();
