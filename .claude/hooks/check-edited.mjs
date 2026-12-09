#!/usr/bin/env node
// PostToolUse-Hook (Edit/Write): prüft eine bearbeitete TypeScript-Datei sofort mit ESLint
// und den ganzen Code mit einem inkrementellen Typecheck. Fehler gehen mit Exitcode 2
// an den Agenten zurück, damit er sie gleich behebt statt erst in der Prüfkette.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  process.exit(0);
}

const root = input.cwd ? resolve(input.cwd) : process.cwd();
const filePath = input.tool_input?.file_path;
if (!filePath || !/\.(ts|mts|tsx)$/.test(filePath) || !existsSync(filePath)) process.exit(0);
const rel = relative(root, resolve(filePath)).replaceAll('\\', '/');
if (rel.startsWith('..') || rel.startsWith('node_modules/')) process.exit(0);

const eslintBin = resolve(root, 'node_modules/eslint/bin/eslint.js');
const tscBin = resolve(root, 'node_modules/typescript/bin/tsc');
if (!existsSync(eslintBin) || !existsSync(tscBin)) {
  process.stderr.write('check-edited: ESLint/TypeScript nicht installiert (npm ci fehlt), Sofort-Prüfung übersprungen.\n');
  process.exit(0);
}

const run = (bin, args) => {
  try {
    execFileSync(process.execPath, [resolve(root, 'node_modules', bin), ...args], { cwd: root, stdio: 'pipe', encoding: 'utf8' });
    return '';
  } catch (error) {
    return `${error.stdout ?? ''}${error.stderr ?? ''}`.trim();
  }
};

const problems = [];
const lint = run('eslint/bin/eslint.js', ['--no-warn-ignored', rel]);
if (lint) problems.push(`ESLint ${rel}:\n${lint}`);
const types = run('typescript/bin/tsc', ['--noEmit', '--incremental', '--tsBuildInfoFile', 'node_modules/.cache/vq-tsc.tsbuildinfo']);
if (types) problems.push(`Typecheck:\n${types.split('\n').slice(0, 30).join('\n')}`);

if (problems.length > 0) {
  process.stderr.write(`${problems.join('\n\n')}\n`);
  process.exit(2);
}
