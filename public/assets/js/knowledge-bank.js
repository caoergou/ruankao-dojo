// Small, independently organised concept set. Numbers identify examples,
// not pages or entries from a commercial course or exam question bank.
const KNOWLEDGE = {};
const FACTS = [];
const COVERAGE = [];

const concepts = [
  { id: 'contract', name: '接口契约', category: '接口契约', facts: [
    ['约定调用时需要提供哪些字段，描述的是接口的【输入】。', ['输出', '部署位置', '界面主题']],
    ['接口文档说明请求失败时的含义与响应方式，定义的是【错误语义】。', ['字体大小', '目录层级', '设备颜色']]
  ] },
  { id: 'constraints', name: '数据约束', category: '数据约束', facts: [
    ['借书卡编号不能重复，可使用数据库的【唯一约束|UNIQUE】。', ['背景图片', '分页按钮', '随机排序']],
    ['一条借阅记录所引用的读者必须存在，可用【外键约束|外键】表达这种引用关系。', ['页面标题', '字体回退', '浏览历史']]
  ] },
  { id: 'states', name: '交互与状态', category: '交互与状态', facts: [
    ['用状态、事件和转换条件描述预约流程，可以建立【状态机】。', ['配色表', '图标库', '静态封面']],
    ['状态转换前必须满足的业务条件，可以称为【前置条件】。', ['页面阴影', '文件扩展名', '字号']]
  ] },
  { id: 'search', name: '检索策略', category: '检索策略', facts: [
    ['图书列表只返回本次需要的一部分结果，这种分段获取方式称为【分页】。', ['授权', '归还', '配色']],
    ['为加快按某些字段查找记录而建立的辅助数据结构，通常称为【索引】。', ['预约表单', '操作提示', '通知标题']]
  ] },
  { id: 'security', name: '安全设计', category: '安全设计', facts: [
    ['确认访问者身份的过程，通常称为【认证|身份认证】。', ['分页', '排序', '样式继承']],
    ['在身份明确后判断是否允许操作某项资源的过程，称为【授权】。', ['压缩', '排版', '计时']]
  ] },
  { id: 'verification', name: '验证方法', category: '验证方法', facts: [
    ['测试报名人数接近、达到和超过上限的行为，体现【边界值分析|边界值测试】。', ['界面换肤', '目录重命名', '随机配色']],
    ['修改预约规则后，重新检查原先正常的报名和取消等相关功能，属于【回归测试】。', ['图标绘制', '磁盘清理', '封面生成']]
  ] }
];

for (const [index, concept] of concepts.entries()) {
  const unit = { id: 'open-concept-' + concept.id, source: 'basics', number: String(index + 1).padStart(2, '0'), title: concept.name, page: null, topic: concept.id, questionIds: [] };
  COVERAGE.push(unit);
  KNOWLEDGE[concept.id] = { ...concept, refs: [unit] };
  for (const [factIndex, [line, wrong]] of concept.facts.entries()) {
    const mark = line.match(/【([^】]+)】/);
    if (!mark) throw Error('Missing concept answer: ' + concept.id);
    const answers = mark[1].split('|');
    const fact = { id: 'open-fact-' + concept.id + '-' + (factIndex + 1), topic: concept.id, category: concept.category, title: concept.name, answer: answers[0], aliases: answers.slice(1), prompt: line.replace(mark[0], '〔1〕'), statement: line.replace(mark[0], answers[0]), refs: [unit] };
    FACTS.push(fact);
    const common = { tag: concept.category, source: 'basics', page: null, loc: '概念示例 ' + unit.number, knowledgeId: fact.id, topicId: concept.id, coverageRefs: [unit.id], sourceRefs: [{ source: 'basics', number: unit.number }], explain: fact.statement + ' 本题用于基础概念练习，具体设计仍需结合业务条件判断。' };
    const choice = { ...common, id: fact.id + '-choose', type: 'term', title: concept.name + ' · 辨认', prompt: '选择合适的概念补全：' + fact.prompt, answer: fact.answer, aliases: fact.aliases, wrong };
    const recall = { ...common, id: fact.id + '-recall', type: 'gap', title: concept.name + ' · 回忆', prompt: fact.prompt, answers: [answers], hints: ['首个参考答案共 ' + fact.answer.length + ' 个字符。'] };
    BANK.push(choice, recall);
    unit.questionIds.push(choice.id, recall.id);
  }
}
