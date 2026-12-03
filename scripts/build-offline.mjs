#!/usr/bin/env node
// 把站点打包成单文件离线版：CSS、JS、图标全部内联，双击即可用
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public');
const outFile = join(root, 'docs', 'offline', '架构师练笔场.html');

let html = readFileSync(join(publicDir, 'index.html'), 'utf8');

const css = html.match(/<link rel="stylesheet" href="([^"]+)">/);
if (!css) throw new Error('index.html 里找不到样式表引用');
html = html.replace(css[0], `<style>\n${readFileSync(join(publicDir, css[1]), 'utf8')}\n</style>`);

html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => {
  const code = readFileSync(join(publicDir, src), 'utf8');
  return `<script>\n${code}\n</script>`;
});

// 图标转 data URI，单文件搬走后仍能显示
const icon = readFileSync(join(publicDir, 'favicon.svg'));
html = html.replace(
  /<link rel="icon"[^>]*>/,
  `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon.toString('base64')}">`,
);

const leftovers = html.match(/(?:src|href)="(?!data:|#|https?:)[^"]+"/g);
if (leftovers) throw new Error(`离线版仍有外部引用：${leftovers.join(', ')}`);

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, html);

const kb = (statSync(outFile).size / 1024).toFixed(0);
console.log(`离线单文件已生成：${outFile}（${kb} KB）`);
