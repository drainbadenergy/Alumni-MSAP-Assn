#!/usr/bin/env node

/**
 * @fileoverview Automated Secret & Credential Leak Scanner
 *
 * Scans all repository files (code, docs, workflows, configs) to ensure
 * no live secrets, passwords, or API keys are committed or staged.
 *
 * Usage: node scripts/scan-secrets.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const PATTERNS = [
  {
    name: 'Google 16-char App Password Assignment',
    // Matches: SMTP_PASS=abcd efgh ijkl mnop or app_password: abcd efgh ijkl mnop or | SMTP_PASS | abcd efgh...
    regex: /(?:smtp_pass|app_pass(?:word)?|gmail_pass(?:word)?)\s*[:=|]\s*[`'"]?[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}\s+[a-z]{4}[`'"]?/i,
  },
  {
    name: 'Supabase Secret / Service Role Key Value',
    // Matches live secret key (not placeholder sb_secret_...)
    regex: /SUPABASE_(SECRET|SERVICE_ROLE)_KEY\s*[:=]\s*[`'"]?sb_secret_[a-zA-Z0-9_\-.]{20,}/,
  },
  {
    name: 'Real Hardcoded JWT Secret Key',
    // Matches literal JWT secret string not referencing process.env or placeholder
    regex: /JWT_SECRET\s*[:=]\s*[`'"](?!(?:process\.env|super_secret_jwt_key|your-jwt-secret))[a-zA-Z0-9_\-.]{32,}[`'"]/,
  },
  {
    name: 'Hardcoded SMTP Password',
    // Matches literal password string not referencing process.env or placeholder
    regex: /SMTP_PASS\s*[:=]\s*[`'"](?!(?:process\.env|your[-_]16char|your_16char))[a-zA-Z0-9_\-. ]{8,}[`'"]/,
  },
  {
    name: 'RSA/EC/DSA Private Key Body',
    regex: /-----BEGIN\s+([A-Z\s]+)?PRIVATE KEY-----\r?\n[a-zA-Z0-9+/=]{20,}/,
  },
];

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.idea', '.vscode']);
const IGNORED_FILES = new Set(['.env', '.env.local', 'package-lock.json', 'scan-secrets.js']);

let findings = [];

function scanDirectory(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        scanDirectory(fullPath);
      }
    } else if (entry.isFile()) {
      if (
        IGNORED_FILES.has(entry.name) ||
        entry.name.endsWith('.png') ||
        entry.name.endsWith('.jpg') ||
        entry.name.endsWith('.jpeg') ||
        entry.name.endsWith('.svg') ||
        entry.name.endsWith('.webp')
      ) {
        continue;
      }

      const content = fs.readFileSync(fullPath, 'utf8');

      // Check against patterns
      for (const { name, regex } of PATTERNS) {
        if (regex.test(content)) {
          findings.push({
            file: path.relative(rootDir, fullPath),
            pattern: name,
          });
        }
      }
    }
  }
}

console.log('🔒 Running repository secret scan...');
scanDirectory(rootDir);

if (findings.length > 0) {
  console.error('\n🚨 CRITICAL SECURITY ALERT: Potential secrets detected in codebase!');
  console.table(findings);
  console.error('\nPlease remove all credentials before committing or pushing code.');
  process.exit(1);
} else {
  console.log('✅ Secrets scan passed: No hardcoded credentials detected in repository.');
  process.exit(0);
}
