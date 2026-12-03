// Fictional learning scenarios written for this public repository.
const LESSONS = [];
const criteria = (label, words) => ({ label, words });

function registerLesson(unit) {
  const { id, name, tag, source, text, holes, cues, points, fast, fastSample, fastPoints, examArea = '架构设计与案例论证' } = unit;
  const loc = '虚构场景 · ' + name;
  LESSONS.push({ id, name, tag, source, loc, examArea });
  const common = { tag, source, loc, examArea, lesson: id, explain: '软考关联：' + examArea + '。本题为独立编写的虚构训练场景，练习按需求、措施、验证和取舍组织论证；关键词与字数反馈不判断方案正确性，也不预测考试成绩。' };
  BANK.push({ ...common, id: id + '-copy', type: 'type', kind: 'paragraph', title: name + ' · 照打', text });
  let prompt = text;
  holes.forEach((answers, index) => {
    if (!prompt.includes(answers[0])) throw Error('Missing lesson phrase: ' + id);
    prompt = prompt.replace(answers[0], `〔${index + 1}〕`);
  });
  BANK.push({ ...common, id: id + '-cloze', type: 'gap', kind: 'cloze', title: name + ' · 回忆', prompt, answers: holes, hints: holes.map(a => '回忆本段的“' + a[0].length + '字”关键表达') });
  BANK.push({ ...common, id: id + '-rewrite', type: 'write', kind: 'rewrite', title: name + ' · 组织段落', prompt: '按系统架构设计论文的短段练习，说明需求约束、设计措施、验证与取舍。使用本题虚构条件，不编造实际取得的效果。', cues, criteria: points, sample: text, minChars: 70, targetMax: 180 });
  BANK.push({ ...common, id: id + '-sprint', type: 'write', kind: 'sprint', title: name + ' · 90秒表达', prompt: fast, cues: '先直接回答问题，再说明机制与适用条件。', criteria: fastPoints, sample: fastSample, minChars: 35, targetMax: 110, targetSeconds: 90 });
}

registerLesson({
  id: 'open-library', name: '图书借阅：保存业务约束', tag: '数据约束', source: 'cases', examArea: '数据库一致性、状态建模与并发控制',
  text: '假设社区图书室新增线上借阅功能，同一本实体书同一时间只能借给一位读者。设计中用借阅状态记录占用情况，把可借检查与状态转换作为原子操作，防止两个请求同时通过检查。归还时记录时间并恢复可借状态。验证计划安排两位读者同时申请同一本书，检查是否只生成一条有效借阅记录，并补查重复归还。该模型暂不处理预约排队，新增预约前还需补充规则。',
  holes: [['借阅状态', '书籍借阅状态'], ['状态转换', '借阅状态转换'], ['预约排队', '排队预约']],
  cues: '一本实体书的占用约束 → 借阅与归还状态 → 同时申请的检查 → 暂不覆盖预约排队',
  points: [criteria('业务约束', ['同一本', '一位读者', '占用']), criteria('状态设计', ['状态', '归还']), criteria('并发检查', ['同时', '有效借阅']), criteria('范围边界', ['预约', '排队'])],
  fast: '模拟图书室中，只在页面上禁用已借出图书的按钮够用吗？用两三句话说明还要检查什么。',
  fastSample: '页面按钮只能帮助理解状态。服务端仍要把可借检查与状态更新作为原子操作，并验证两位读者同时提交的情况，避免两个旧页面都通过检查。',
  fastPoints: [criteria('页面作用', ['页面', '按钮']), criteria('业务检查', ['可借', '状态']), criteria('同时提交', ['同时', '两位', '并发'])]
});

registerLesson({
  id: 'open-notice', name: '站内通知：区分事件与展示', tag: '接口契约', source: 'cases', examArea: '事件驱动架构、接口契约与一致性',
  text: '假设读书会允许成员订阅活动提醒。时间变更后，发布方记录变更事件，消费者按订阅关系生成站内通知。事件与收件人通知分开建模，减少发布方对通知逻辑的直接依赖。查询接口返回标题、生成时间和已读状态。异步处理需考虑重复与延迟；验证还应检查取消订阅后是否停止生成新通知。本例只设计站内展示，外部消息发送另行约定。',
  holes: [['变更事件', '活动变更事件'], ['订阅关系', '成员订阅关系'], ['已读状态', '阅读状态']],
  cues: '活动变更 → 事件与收件人通知分开 → 返回展示字段 → 检查取消订阅 → 限定站内范围',
  points: [criteria('触发来源', ['变更', '事件']), criteria('面向收件人', ['订阅', '收件人']), criteria('接口字段', ['标题', '时间', '状态']), criteria('取消订阅检查', ['取消', '停止']), criteria('讨论范围', ['站内', '外部'])],
  fast: '用两三句话说明：记录了活动变更事件后，为什么还需要生成面向成员的通知？',
  fastSample: '变更事件只描述活动发生的变化，并未确定谁需要看到。系统还要依据订阅关系生成各成员的通知，保存已读状态，才能支持个人通知列表。',
  fastPoints: [criteria('事件含义', ['事件', '变化']), criteria('收件人规则', ['订阅', '成员']), criteria('个人展示', ['已读', '列表'])]
});

registerLesson({
  id: 'open-writing', name: '活动预约：把结论写到证据上', tag: '论证表达', source: 'writing', examArea: '质量需求验证与论文证据表达',
  text: '假设活动预约原型需要判断是否适合试用。论证先写明使用场景、本轮目标和负载条件，再检查报名与取消流程。验证记录包含输入条件、预期结果和实际观察，并覆盖名额边界与异常提交。发现差异后调整规则或实现，在相同条件下复测。报告只描述已检查场景，对尚未检查的移动端体验保留说明，使质量结论与验证证据对应。',
  holes: [['使用场景', '业务场景'], ['预期结果', '期望结果'], ['实际观察', '实际结果']],
  cues: '原型试用目标 → 报名与取消 → 条件和结果 → 差异处理 → 未检查范围',
  points: [criteria('明确目标', ['目标', '试用']), criteria('验证对象', ['报名', '取消']), criteria('记录依据', ['输入', '预期', '观察']), criteria('保留边界', ['尚未', '未检查', '移动端'])],
  fast: '把“预约功能体验很好”展开为有检查对象和适用范围的两三句话，不能编造测试数字。',
  fastSample: '准备检查报名与取消流程，记录输入条件、预期结果和实际观察，再判断原型是否适合试用。当前尚未检查移动端体验，报告中应明确保留这一范围。',
  fastPoints: [criteria('具体对象', ['报名', '取消']), criteria('验证依据', ['预期', '观察', '记录']), criteria('结论范围', ['尚未', '移动端', '范围'])]
});
