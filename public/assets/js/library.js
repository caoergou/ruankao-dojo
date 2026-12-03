function syncKnowledgeChoices() {
  const select = $('#knowledgeUnit');
  const previous = select.value;
  const topic = $('#topic').value;
  const units = COVERAGE.filter(unit => matchesSource(unit) && (topic === 'all' || KNOWLEDGE[unit.topic].category === topic));
  select.innerHTML = '<option value="all">全部概念，优先练未掌握的</option>' + units.map(unit => `<option value="${esc(unit.id)}">示例 ${esc(unit.number)} · ${esc(unit.title)}</option>`).join('');
  if (units.some(unit => unit.id === previous)) select.value = previous;
}

function showCoverage() {
  const rows = COVERAGE.map(unit => {
    const trained = unit.questionIds.filter(id => (state.mastery[id] || 0) > 0).length;
    return `<tr><td>${esc(unit.number)}</td><td><button class="coverage-jump" data-unit="${esc(unit.id)}">${esc(unit.title)}</button></td><td>${unit.questionIds.length}</td><td>${trained} / ${unit.questionIds.length}</td></tr>`;
  }).join('');
  modal('开放版概念清单', `<p>本版独立组织了 ${COVERAGE.length} 个概念示例、${FACTS.length} 个回忆目标；每个目标提供选择与填空两种练法。编号仅用于定位本项目示例。清单只说明现有练习范围，不表示覆盖考试大纲。</p><p>案例与表达任务均为虚构场景。字数和关键词反馈用于辅助练习，不能判断论文质量或预测考试成绩。</p><table class="coverage-table"><thead><tr><th>示例编号</th><th>概念（点击开练）</th><th>练习数</th><th>已练题数</th></tr></thead><tbody>${rows}</tbody></table>`);
  $$('.coverage-jump').forEach(button => {
    button.onclick = () => {
      const unit = COVERAGE.find(item => item.id === button.dataset.unit);
      mode = 'library';
      $('#topic').value = 'all';
      $('#materialSource').value = unit.source;
      syncLessonChoices();
      syncKnowledgeChoices();
      $('#knowledgeUnit').value = unit.id;
      $('#modal').close();
      makeRound();
    };
  });
}

function initLibrary() {
  $('#coverageButton').onclick = showCoverage;
  $('#knowledgeUnit').onchange = () => { mode = 'library'; makeRound(); };
  $$('.deck-button').forEach(button => {
    button.onclick = () => {
      mode = 'library';
      $('#topic').value = 'all';
      $('#materialSource').value = button.dataset.deck;
      syncLessonChoices();
      syncKnowledgeChoices();
      makeRound();
    };
  });
  syncKnowledgeChoices();
}
