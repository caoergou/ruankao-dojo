#!/usr/bin/env node
// 用 node --check 逐个校验前端脚本语法（不含模块化，保持原样）
import { readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jsDir = join(root, 'public', 'assets', 'js');
const files = readdirSync(jsDir).filter((name) => name.endsWith('.js')).sort();

let failed = 0;
for (const name of files) {
  const result = spawnSync(process.execPath, ['--check', join(jsDir, name)], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed += 1;
    console.error(`语法错误：${name}\n${result.stderr.trim()}`);
  }
}

if (failed) {
  console.error(`\n${failed} 个脚本语法检查失败。`);
  process.exit(1);
}
console.log(`语法检查通过：${files.length} 个脚本。`);
