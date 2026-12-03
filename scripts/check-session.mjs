#!/usr/bin/env node
// Exercise the actual storage listener, including delivery of an outdated event.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const listeners = new Map();
let stored = 'latest';
let unreadable = false;
const context = vm.createContext({
  KEY: 'test-progress',
  document: { addEventListener() {} },
  addEventListener: (name, handler) => listeners.set(name, handler),
  localStorage: { getItem() { if (unreadable) throw Error('unavailable'); return stored; } },
});
vm.runInContext(readFileSync(fileURLToPath(new URL('../public/assets/js/session.js', import.meta.url)), 'utf8'), context);
vm.runInContext("persistenceReady=true; expectedRaw='latest'; globalThis.conflicts=0; conflictNotice=()=>{globalThis.conflicts++;};", context);
const notify = listeners.get('storage');
assert.equal(typeof notify, 'function');

// An earlier notification can arrive after this document has already saved again.
notify({ key: 'test-progress', newValue: 'older' });
assert.equal(context.conflicts, 0, 'An outdated event must not lock the current document');
stored = 'another-tab';
notify({ key: 'test-progress', newValue: 'another-tab' });
assert.equal(context.conflicts, 1, 'A real concurrent change must still stop overwrites');
notify({ key: 'test-progress-backup', newValue: 'older' });
assert.equal(context.conflicts, 1, 'Backup-key changes must not pause the main record');
vm.runInContext('persistenceReady=false;', context);
notify({ key: 'test-progress', newValue: 'another-tab' });
assert.equal(context.conflicts, 1, 'Ignore notifications before persistence is ready');
vm.runInContext('persistenceReady=true;', context);
unreadable = true;
notify({ key: 'test-progress', newValue: 'anything' });
assert.equal(context.conflicts, 2, 'Unavailable storage must not permit a silent overwrite');
console.log('保存冲突回归通过：延迟事件、真实变更、备份键、初始化和存储异常。');
