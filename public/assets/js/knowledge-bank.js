// Original practice aligned with Software Architect knowledge areas.
// These are independent exercises, not copied past papers or an official syllabus.
const KNOWLEDGE = {};
const FACTS = [];
const COVERAGE = [];

const concepts = [
  { id: 'contract', name: '接口契约', category: '接口契约', examArea: '系统设计与接口设计', facts: [
    ['支付接口要求调用方传入订单号、金额与幂等标识。这些请求参数属于接口约定的【输入】。', ['输出', '后置条件', '部署约束'], '输入说明调用方提供什么；输出说明返回什么。后置条件描述调用结束后应满足的状态，部署约束规定运行条件。'],
    ['接口为参数非法、权限不足和资源不存在分别规定错误码及含义，体现契约中的【错误语义】。', ['输入数据类型', '部署约束', '存储模式'], '错误语义让调用方理解失败并选择后续处理。字段类型、部署条件和存储结构不能替代错误含义约定。']
  ] },
  { id: 'constraints', name: '数据约束', category: '数据约束', examArea: '数据库设计与完整性', facts: [
    ['读者表已有内部主键，要求非空借书卡编号在全表不得重复，应为该字段设置【唯一约束|UNIQUE】。', ['外键约束', '非空约束', '默认值约束'], '唯一约束处理重复；外键约束处理引用，非空约束处理缺失，默认值只提供省略字段时的初始值。'],
    ['借阅表中的读者编号必须引用读者表已有记录，可用【外键约束|外键】表达这种引用完整性。', ['唯一约束', '非空约束', '默认值约束'], '外键约束关联被引用记录；唯一、非空和默认值都不能单独保证引用目标存在。']
  ] },
  { id: 'states', name: '交互与状态', category: '交互与状态', examArea: '软件系统建模', facts: [
    ['对预约对象的待确认、已确认、已取消状态，以及由事件触发的转换进行建模，可使用【状态机】。', ['类图', '部署图', '数据流图'], '状态机关注单个对象的动态生命周期；类图描述静态结构，部署图描述运行节点，数据流图侧重数据处理。'],
    ['执行确认借阅操作前，要求读者账号有效且实体书可借。这些操作开始前应成立的条件称为【前置条件】。', ['后置条件', '类不变式', '返回值'], '前置条件规定调用开始的要求；后置条件规定结束后的保证，类不变式是对象在约定稳定时刻应持续满足的约束。']
  ] },
  { id: 'search', name: '检索策略', category: '检索策略', examArea: '数据库应用与性能设计', facts: [
    ['检索接口将有序结果分批返回，每批只给出一段记录，而非每次传输全部结果，这种机制称为【分页】。', ['分片', '分区', '复制'], '分页控制单次结果规模；分片和分区组织数据存储，复制维护数据副本。分页仍需明确稳定排序与数据变化时的行为。'],
    ['为加快按订单编号查找记录而建立辅助访问结构，同时接受额外存储与写入维护成本，这种结构通常是【索引】。', ['视图', '外键', '事务日志'], '索引改善特定访问路径；普通视图主要表达逻辑查询，外键表达引用约束，事务日志支持恢复等机制。索引收益取决于查询和数据分布。']
  ] },
  { id: 'security', name: '安全设计', category: '安全设计', examArea: '信息系统安全', facts: [
    ['用户提交凭证后，系统首先验证其声称的身份，这一过程通常称为【认证|身份认证】。', ['授权', '审计', '加密'], '认证回答身份问题；授权决定能执行的操作，审计记录行为，加密保护信息。身份通过验证后仍需检查访问权限。'],
    ['系统已确认用户身份，接着按角色与资源规则判断是否允许导出名单，这属于【授权】。', ['认证', '审计', '加密'], '授权决定特定主体能否执行特定操作；登录认证、审计日志和数据加密不能单独替代资源权限判断。']
  ] },
  { id: 'verification', name: '验证方法', category: '验证方法', examArea: '软件测试与质量保证', facts: [
    ['对允许1至10人的报名功能，重点检查0、1、2、9、10、11这些临界值及相邻值，采用的是【边界值分析|边界值测试】。', ['等价类划分', '判定表测试', '状态迁移测试'], '此题强调边界及其邻近值。等价类划分关注输入分组，判定表关注条件组合，状态迁移测试关注状态和事件。'],
    ['修改预约取消规则后，重新执行原有报名、取消及相关查询用例，检查修改是否破坏既有功能，属于【回归测试】。', ['确认测试', '压力测试', '恢复测试'], '回归测试关注变更对既有行为的影响；确认测试关注满足需求，压力测试考察高负载，恢复测试验证故障后的恢复能力。']
  ] },
  { id: 'architecture-styles', name: '架构风格', category: '架构设计', examArea: '软件架构风格与设计', facts: [
    ['系统按表示、业务、数据访问划分逻辑职责，并约束层间依赖，主要采用【分层架构|分层风格|分层】。', ['事件驱动架构', '管道过滤器架构', '微内核架构'], '分层架构以职责与依赖方向组织系统；事件驱动围绕事件通信，管道过滤器围绕连续数据变换，微内核围绕稳定内核及扩展。逻辑分层不要求每层独占一台服务器。'],
    ['订单完成后发布事件，通知、积分与分析模块各自订阅处理，发布方不逐一同步调用它们，主要采用【事件驱动架构|事件驱动风格|事件驱动】。', ['分层架构', '管道过滤器架构', '微内核架构'], '事件驱动通过事件通道降低生产者与消费者的直接耦合；还需处理重复、顺序、失败和数据一致性。它没有消除业务语义上的依赖。']
  ] },
  { id: 'architecture-evaluation', name: '架构评估', category: '架构评估', examArea: '架构分析与评估', facts: [
    ['在ATAM分析中，已识别某缓存参数的变化会显著影响响应时间；就这一性能属性而言，该参数对应【敏感点】。', ['权衡点', '风险点', '非风险点'], '敏感点描述架构决策与某质量属性的显著联系。权衡点涉及多个质量属性；风险点是可能不利于目标的决策，非风险点是分析后认为可接受的决策。'],
    ['在ATAM分析中，提高加密强度改善安全性，同时增加计算开销、影响性能，这一决策体现【权衡点】。', ['风险点', '非风险点', '质量属性场景'], '权衡点是同时影响多个质量属性的架构决策，这里体现安全与性能的取舍。场景用于具体描述质量要求，风险与非风险判断还需结合目标和证据。']
  ] },
  { id: 'quality-attributes', name: '质量属性', category: '质量属性', examArea: '质量需求与架构设计', facts: [
    ['新增一种支付渠道时，希望仅调整少量模块并控制修改成本，此处重点关注的质量属性是【可修改性】。', ['可用性', '可靠性', '保密性'], '可修改性关注实现变更所需的代价。可用性关注可提供服务的程度，可靠性关注规定条件和时间内持续正确运行，保密性关注未授权的信息访问。'],
    ['服务实例发生故障后，通过冗余与切换缩短业务中断时间，直接改善的质量属性主要是【可用性】。', ['可修改性', '可靠性', '保密性'], '本题关注故障后的服务中断时间，未说明故障发生频率降低。冗余和切换帮助保持服务可用，仍需防范共同故障和恢复失败。']
  ] },
  { id: 'distributed-resilience', name: '分布式可靠性', category: '分布式设计', examArea: '分布式架构与可靠性设计', facts: [
    ['下游服务持续失败时，暂时停止调用并快速返回，等待后再以少量请求探测恢复，这种保护机制称为【熔断|熔断器模式|断路器模式|熔断器|断路器】。', ['重试', '负载均衡', '服务发现'], '熔断在持续故障时限制无效调用；重试再次尝试操作，负载均衡分配流量，服务发现定位实例。熔断阈值和恢复探测仍需按故障特征设计。'],
    ['网络超时导致同一创建订单请求被再次提交，系统按业务请求标识避免重复创建订单，主要依赖【幂等处理|幂等性|幂等设计|幂等|请求去重】。', ['服务发现', '负载均衡', '分布式追踪'], '幂等处理控制重复执行的业务效果；定位服务、分配流量和追踪请求本身不能保证去重。重试有副作用的操作时，应先设计幂等或去重机制。']
  ] }
];

for (const [index, concept] of concepts.entries()) {
  const examArea = concept.examArea || concept.category;
  const unit = { id: 'open-concept-' + concept.id, source: 'basics', number: String(index + 1).padStart(2, '0'), title: concept.name, page: null, topic: concept.id, questionIds: [] };
  COVERAGE.push(unit);
  KNOWLEDGE[concept.id] = { ...concept, refs: [unit] };
  for (const [factIndex, [line, wrong, note]] of concept.facts.entries()) {
    const mark = line.match(/【([^】]+)】/);
    if (!mark) throw Error('Missing concept answer: ' + concept.id);
    const answers = mark[1].split('|');
    const fact = { id: 'open-fact-' + concept.id + '-' + (factIndex + 1), topic: concept.id, category: concept.category, title: concept.name, answer: answers[0], aliases: answers.slice(1), prompt: line.replace(mark[0], '〔1〕'), statement: line.replace(mark[0], answers[0]), refs: [unit] };
    FACTS.push(fact);
    const common = { tag: concept.category, source: 'basics', page: null, loc: '软考知识点 · ' + concept.name, examArea, knowledgeId: fact.id, topicId: concept.id, coverageRefs: [unit.id], sourceRefs: [{ source: 'basics', number: unit.number }], explain: '软考关联：' + examArea + '。' + fact.statement + ' ' + (note || '请结合题干条件区分相关概念。') };
    const choice = { ...common, id: fact.id + '-choose', type: 'term', title: concept.name + ' · 场景辨析', prompt: '选择合适的概念补全：' + fact.prompt, answer: fact.answer, aliases: fact.aliases, wrong };
    const recall = { ...common, id: fact.id + '-recall', type: 'gap', title: concept.name + ' · 回忆', prompt: fact.prompt, answers: [answers], hints: ['首个参考答案共 ' + fact.answer.length + ' 个字符。'] };
    BANK.push(choice, recall);
    unit.questionIds.push(choice.id, recall.id);
  }
}
