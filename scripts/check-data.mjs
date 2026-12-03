#!/usr/bin/env node
// Execute trusted repository data scripts and validate the links consumed by the UI.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const context = vm.createContext({});
for (const name of ['bank.js', 'paper-bank.js', 'knowledge-bank.js']) {
  vm.runInContext(readFileSync(join(root, 'public/assets/js', name), 'utf8'), context, {
    filename: name,
    timeout: 5000,
  });
}
const { SOURCES, BANK, LESSONS, KNOWLEDGE, FACTS, COVERAGE } = vm.runInContext(
  '({ SOURCES, BANK, LESSONS, KNOWLEDGE, FACTS, COVERAGE })', context,
);
const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
function uniqueIds(items, label) {
  assert(items.every((item) => nonempty(item.id)), `${label}: missing id`);
  assert.equal(new Set(items.map((item) => item.id)).size, items.length, `${label}: duplicate id`);
}
assert(BANK.length > 0, 'The app needs at least one exercise');
uniqueIds(BANK, 'BANK');
uniqueIds(LESSONS, 'LESSONS');
uniqueIds(FACTS, 'FACTS');
uniqueIds(COVERAGE, 'COVERAGE');
const cards = new Map(BANK.map((card) => [card.id, card]));
const facts = new Map(FACTS.map((fact) => [fact.id, fact]));
const lessons = new Set(LESSONS.map((lesson) => lesson.id));
const units = new Map(COVERAGE.map((unit) => [unit.id, unit]));

for (const card of BANK) {
  const label = card.id;
  assert(SOURCES[card.source], `${label}: unknown source`);
  assert(nonempty(card.title) && nonempty(card.tag), `${label}: missing title or topic`);
  assert(['type', 'term', 'gap', 'write'].includes(card.type), `${label}: unknown exercise type`);
  if (card.lesson) assert(lessons.has(card.lesson), `${label}: unknown lesson`);
  if (card.type === 'type') assert(nonempty(card.text), `${label}: missing typing text`);
  if (card.type === 'term') {
    assert(nonempty(card.prompt) && nonempty(card.answer), `${label}: missing question or answer`);
    assert(Array.isArray(card.wrong) && card.wrong.length === 3, `${label}: need three distractors`);
    const choices = [card.answer, ...card.wrong];
    assert(choices.every(nonempty), `${label}: empty choice`);
    assert.equal(new Set(choices).size, 4, `${label}: duplicate choices`);
  }
  if (card.type === 'gap') {
    assert(nonempty(card.prompt), `${label}: missing prompt`);
    assert(card.answers?.length > 0, `${label}: missing answers`);
    assert.equal(card.hints?.length, card.answers.length, `${label}: missing hints`);
    const blanks = [...card.prompt.matchAll(/〔(\d+)〕/g)].map((match) => Number(match[1]));
    assert.equal(blanks.length, card.answers.length, `${label}: blank/answer count mismatch`);
    for (let i = 0; i < card.answers.length; i += 1) {
      assert(blanks.includes(i + 1), `${label}: missing numbered blank`);
      assert(card.answers[i]?.length && card.answers[i].every(nonempty), `${label}: empty accepted answer`);
    }
  }
  if (card.type === 'write') {
    assert(nonempty(card.prompt) && nonempty(card.sample), `${label}: missing writing prompt or sample`);
    assert(card.criteria?.length > 0, `${label}: missing writing criteria`);
    for (const criterion of card.criteria) {
      assert(nonempty(criterion.label) && criterion.words?.length > 0, `${label}: incomplete criterion`);
      assert(criterion.words.every(nonempty), `${label}: empty criterion keyword`);
    }
    if (card.kind === 'sprint') assert(card.targetSeconds > 0, `${label}: missing timer target`);
  }
  for (const id of card.coverageRefs || []) {
    assert(units.has(id), `${label}: unknown coverage entry`);
    assert(units.get(id).questionIds.includes(label), `${label}: missing coverage backlink`);
    const fact = facts.get(card.knowledgeId);
    assert(fact && KNOWLEDGE[fact.topic], `${label}: unknown recall target`);
    assert.equal(fact.topic, units.get(id).topic, `${label}: coverage topic mismatch`);
  }
}
for (const lesson of LESSONS) {
  assert(SOURCES[lesson.source], `${lesson.id}: unknown lesson source`);
  assert(nonempty(lesson.name) && nonempty(lesson.tag), `${lesson.id}: incomplete lesson metadata`);
  const linked = BANK.filter((card) => card.lesson === lesson.id);
  assert(linked.length > 0 && linked.length <= 5, `${lesson.id}: lesson must fit a five-card session`);
}
for (const unit of COVERAGE) {
  assert(SOURCES[unit.source] && KNOWLEDGE[unit.topic], `${unit.id}: invalid source or topic`);
  assert(unit.questionIds?.length > 0, `${unit.id}: no linked exercises`);
  assert.equal(new Set(unit.questionIds).size, unit.questionIds.length, `${unit.id}: duplicate exercise link`);
  for (const id of unit.questionIds) {
    assert(cards.get(id)?.coverageRefs?.includes(unit.id), `${unit.id}: invalid exercise backlink`);
  }
}
for (const type of ['type', 'term', 'gap', 'write']) {
  assert(BANK.some((card) => card.type === type), `No exercises for navigation mode: ${type}`);
}
for (const kind of ['cloze', 'rewrite', 'sprint']) {
  assert(BANK.some((card) => card.kind === kind), `No exercises for navigation mode: ${kind}`);
}
console.log(`题库自检通过：${BANK.length} 道练习、${LESSONS.length} 组训练、${COVERAGE.length} 个示例条目。`);
