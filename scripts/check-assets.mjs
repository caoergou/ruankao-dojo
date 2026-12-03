#!/usr/bin/env node
// 校验 index.html 引用的本地资源都存在，且发布目录结构完整
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public');
const errors = [];

const required = ['index.html', '404.html', 'favicon.svg', 'robots.txt', '_headers'];
for (const file of required) {
  if (!existsSync(join(publicDir, file))) errors.push(`缺少必需文件：public/${file}`);
}

const html = readFileSync(join(publicDir, 'index.html'), 'utf8');
const refs = new Set();
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const ref = match[1];
  if (/^(?:[a-z]+:|\/\/|#)/i.test(ref)) continue;
  refs.add(ref.startsWith('/') ? ref.slice(1) : ref);
}

for (const ref of refs) {
  const target = join(publicDir, ref);
  if (!existsSync(target)) errors.push(`index.html 引用的资源不存在：${ref}`);
  else if (statSync(target).size === 0) errors.push(`引用的资源是空文件：${ref}`);
}

const jsDir = join(publicDir, 'assets', 'js');
const shipped = readdirSync(jsDir).filter((name) => name.endsWith('.js'));
for (const name of shipped) {
  if (!refs.has(`assets/js/${name}`)) errors.push(`脚本未被 index.html 引用：assets/js/${name}`);
}

// The 404 page runs at the missing URL, including nested paths and custom domains.
const notFound = readFileSync(join(publicDir, '404.html'), 'utf8');
const notFoundScript = notFound.match(/<script>([\s\S]*?)<\/script>/)?.[1];
if (!notFoundScript) errors.push('404.html 缺少返回首页逻辑');
else {
  for (const [hostname, pathname, expected] of [
    ['caoergou.github.io', '/ruankao-dojo/missing/nested', '/ruankao-dojo/'],
    ['eric.run.place', '/ruankao-dojo/missing/nested', '/ruankao-dojo/'],
    ['example.github.io', '/fork-name/missing', '/fork-name/'],
    ['localhost', '/missing', '/'],
    ['example.com', '/missing', '/'],
  ]) {
    const link = { href: './' };
    try {
      runInNewContext(notFoundScript, {
        location: { hostname, pathname },
        document: { getElementById: () => link },
      }, { timeout: 1000 });
      if (link.href !== expected) errors.push(`404 返回路径错误：${hostname}${pathname}`);
    } catch (error) {
      errors.push(`404 返回逻辑执行失败：${error.message}`);
    }
  }
}

if (errors.length) {
  console.error('资源自检未通过：');
  for (const line of errors) console.error(`  - ${line}`);
  process.exit(1);
}

console.log(`资源自检通过：${refs.size} 个引用、${shipped.length} 个脚本。`);
