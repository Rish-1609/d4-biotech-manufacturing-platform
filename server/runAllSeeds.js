#!/usr/bin/env node

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const seedScripts = [
  { name: 'Master Data', file: 'src/seedMaster.js' },
  { name: 'Equipment', file: 'src/seedEquipment.js' },
  { name: 'BOMs', file: 'src/seedBOMs.js' },
  { name: 'Production Workspace', file: 'src/seedProductionWorkspace.js' },
  { name: 'Finance Master', file: 'seedFinance.js' },
  { name: 'AR/AP Data', file: 'seedARAPData.js' },
  { name: 'Manufacturing Finance', file: 'seedManufacturingFinance.js' }
];

async function runSeed(scriptFile) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, scriptFile);
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Starting: ${scriptFile}`);
    console.log('='.repeat(60));
    
    const proc = spawn('node', [scriptPath], {
      cwd: __dirname,
      stdio: 'inherit',
      shell: true
    });

    proc.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ ${scriptFile} completed successfully`);
        resolve();
      } else {
        console.warn(`⚠️  ${scriptFile} exited with code ${code}`);
        resolve(); // Continue anyway
      }
    });

    proc.on('error', (err) => {
      console.error(`❌ Error running ${scriptFile}:`, err.message);
      resolve(); // Continue anyway
    });
  });
}

async function main() {
  console.log('\n🌱 Starting comprehensive data seeding...');
  console.log(`Running ${seedScripts.length} seed scripts...\n`);

  for (const seed of seedScripts) {
    console.log(`\n▶️  Running ${seed.name}...`);
    await runSeed(seed.file);
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log('✅ All seeding completed!');
  console.log('='.repeat(60));
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
