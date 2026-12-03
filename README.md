<h1 align="center">架构师练笔场 · ruankao-dojo</h1>

<p align="center">Local-first typing, recall, and writing practice for the System Architect exam.</p>

<p align="center"><strong>把软考论文，练成一场能通关的游戏。</strong></p>

<p align="center">作者自述：我的系统架构设计师论文，2026 年上半年 <strong>38 分</strong> → 下半年 <strong>48 分</strong>，提高了 <strong>10 分</strong>。</p>

<p align="center">术语看着眼熟，落笔却不知道怎么展开？来练笔场打一小局。<br>照打热身、挖空回忆，再把提示收起来，用自己的话写出论证。<br>面向系统架构设计师（软考高级），把表达练习拆成一道道能动手完成的关卡。</p>

- **短回合，随时开一局**：一轮最多 5 题，从一个句子、一小段论证开始。
- **连击、XP 与升级**：独立答对积攒连击，完成练习获得经验，看得见本轮进度与成长。
- **提示逐步撤掉**：同一素材从照打练到续写，再挑战不看开头的独立表达。
- **错题回来再战**：薄弱点留进错题本，下一轮专门练；术语还能从四选一切到直接回忆。

<p align="center"><strong>48 道练习 · 16 道四选一 · 3 组递进训练 · 无需注册 · 支持离线</strong></p>

<p align="center"><a href="https://caoergou.github.io/ruankao-dojo/"><strong>在线开始练习 →</strong></a> · <a href="AGENTS.md">开发约定</a> · <a href="CONTRIBUTING.md">贡献指南</a> · <a href="LICENSE">MIT License</a></p>

[![架构师练笔场桌面界面：训练导航、当前练习与本轮进度](docs/images/dojo-desktop.png)](https://caoergou.github.io/ruankao-dojo/)

## 论文闯关：从照打，到自己写出来

进入「论文专项」，选一个虚构案例，沿着四关走一遍：

| 这一关 | 动手做什么 |
| --- | --- |
| 照打 | 把完整段落输入一遍，熟悉问题、措施与验证怎样衔接 |
| 挖空 | 收起关键表达，试着从记忆中补回来 |
| 组织段落 | 看背景与开头，续写一两句；也能切到独立写作 |
| 90 秒表达 | 用几句话直接回答问题，再补上机制与适用条件 |

不赶进度时，就慢慢想；连击不会因为思考太久而中断。想换节奏，可以玩混合闯关或案例填空。音效和动效都能关闭，练习记录会保存在当前浏览器，下次接着来。

当前公开版包含 **48 道练习、3 组递进训练、6 个概念示例**。内容独立编写，图书借阅、读书会通知和活动预约均为虚构教学场景，适合体验训练方式，尚未覆盖完整考试大纲。

![论文表达练习：给定背景、组织线索与逐项反馈](docs/images/dojo-writing.png)

写作反馈检查字数和收录关键词，完整论证仍需自己或老师审阅。项目与考试组织方、培训机构无隶属关系，不提供历年真题，也不预测考试得分；示例中的职责和结果不能直接当作个人真实业绩。

## 选择题开刷：四选一，答完看解析

进入 **「术语辨析」**，就能刷当前公开版的 **16 道原创四选一示例题**。按 `A–D` 或 `1–4` 选答案，答完立即查看正确选项和解析，再按 `Enter` 继续。做错的题会进入错题重练。

觉得选项眼熟、不确定自己是否真能想起来？点击「不看选项，直接回忆」，把术语自己写出来；已收录的同义词也能匹配。先辨认，再回忆，同一个考点可以多练一步。

![术语辨析选择题：四选一、即时解析与回忆挑战](docs/images/dojo-choice.png)

这套选择题是小规模独立示例，围绕接口契约、数据约束和验证方法等基础概念编写；可按需求继续扩充，当前未收录历年真题。

## 本地运行：一条服务命令

准备 Git 和 Python 3.10+，然后运行：

```bash
git clone https://github.com/caoergou/ruankao-dojo.git
cd ruankao-dojo
python3 scripts/serve.py --port 8765
```

打开 <http://127.0.0.1:8765/>。服务默认只监听本机，按 `Ctrl+C` 停止。也可以用其他静态服务器托管 `public/`。

运行页面无需安装 Node.js 或 npm 依赖，也无需 API Key。

## 检查与离线版

使用 Node.js 22 或更高版本，在项目根目录运行：

```bash
npm run check
npm run build:offline
```

这两个命令只使用 Node.js 内置模块，无需先运行 `npm install`。

`check` 检查入口资源引用、前端脚本语法，以及题库 ID 和关联数据的完整性，并运行保存冲突的回归用例。它不能代替浏览器交互验收或内容审校。

离线版生成到 `docs/offline/架构师练笔场.html`，可直接打开，也可复制到其他设备。修改页面、样式或题库后，需要重新生成。不同浏览器对本地文件存储的支持有差异，使用前可先做一次导出和恢复练习。

## 复制给 Agent：运行或改成你的版本

把下面任意一段完整复制给能操作本机代码的 AI Agent，例如 Codex 或 Claude Code。第二段中的方括号替换成你的需求即可。

### 帮我在本机跑起来

```text
请帮我在本机运行 ruankao-dojo：
https://github.com/caoergou/ruankao-dojo

如果本机还没有仓库，克隆到合适的工作目录；如果已经有，先检查当前分支和未提交改动，保留已有工作，不覆盖目录。
先读仓库 AGENTS.md 和 README.md，再检查运行环境。

页面使用纯静态 HTML/CSS/JavaScript，只需 Python 3.10+：
python3 scripts/serve.py --port 8765
浏览器打开 http://127.0.0.1:8765/ 。如端口已被占用，选一个空闲端口并告诉我地址，不停止其他进程。
运行页面不需要 npm install、Cloudflare 账号或 API Key。不要使用 npm run dev 作为默认启动方式，它是可选的 Cloudflare 开发入口。

如果已安装 Node.js 22+，运行 npm run check 和 npm run build:offline；缺少环境时说明情况，不把未运行的检查写成通过。
实际核对页面加载、模式切换和刷新后继续练习，再告诉我访问地址、运行结果及停止本次服务的方法。
本次只在本地运行，不提交、推送或部署，不修改 GitHub 设置。
```

### 帮我修改内容或功能，并在本地验收

```text
请在 ruankao-dojo 项目中实现下面的需求：
[在这里写具体需求，例如：新增一组“缓存选型”虚构案例，包含照打、挖空、组织段落和90秒表达。]

仓库：https://github.com/caoergou/ruankao-dojo
先检查本地仓库和未提交改动，阅读 AGENTS.md、README.md 及目标文件，再直接实现需求。保留他人的工作，改动限于本次需求。

这是无后端的静态网页，优先复用现有代码，不为普通内容或界面改动引入框架和在线服务。
题目主要在 public/assets/js/bank.js、paper-bank.js、knowledge-bank.js；交互在 app.js、library.js，保存恢复在 session.js，页面和样式在 public/index.html 与 public/assets/style.css。
保持脚本加载顺序及共享数据接口。已有题目 ID 尽量稳定；含义改变时使用新 ID。保留 localStorage、导入导出、多标签页冲突处理和刷新后奖励不重复的行为。
新增题干、解析和案例应独立编写，或提供明确允许再分发的许可。使用虚构场景，不加入真实工作资料、凭证、付费教材全文或个人练习记录。

用 Python 3.10+ 运行 python3 scripts/serve.py --port 8765，打开 http://127.0.0.1:8765/ 验收；端口占用时换空闲端口。页面运行无需 npm install 或 API Key。
用 Node.js 22+ 运行 npm run check、npm run build:offline（均无需 npm install），再实际检查受影响的练习、筛选和保存恢复。涉及界面时补查窄屏与键盘操作，并更新 README 中对应的真实截图。
交付时说明改动文件、验证结果、尚未验证的范围和本地访问地址，不把静态检查通过描述为完整交互验收。

本次只修改和本地验收，不自动提交、推送或部署。推送 main 会触发 GitHub Pages 上线，须等我明确授权后再执行。
```

## 进度由自己保管

进度、错题和写作草稿通过 `localStorage` 保存在当前浏览器。页面不调用在线 AI，不上传练习内容，也没有内置遥测。

- 在页面点击「导出练习记录」，保存 JSON 备份。
- 点击「恢复练习记录」，选择备份并确认恢复。恢复会替换当前页面的记录，可先导出原记录。
- 换浏览器、设备、域名或端口前，先导出，再在新地址恢复。网页和离线文件的进度可能分开保存。
- 清理浏览器网站数据会删除本地记录。导出的 JSON 包含答案和草稿，请妥善保管，提交 Issue 时不要直接附上个人记录。

## 发布到 GitHub Pages

在线地址：<https://caoergou.github.io/ruankao-dojo/>。

[Pages 工作流](.github/workflows/pages.yml) 在推送 `main` 时执行检查与离线构建，再将 `public/` 发布到 GitHub Pages；也支持在 Actions 页面手动运行。普通功能分支和 Pull Request 不会直接发布网站。

Fork 后首次发布，需要在仓库 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**，并按自己的账号和仓库名更新 README 的在线链接。发布前确认改动与目标；`main` 的推送会影响线上版本。

<details>
<summary>其他静态托管与 Cloudflare</summary>

可以把 `public/` 放到其他静态托管服务。仓库也保留了 `wrangler.jsonc`，需要使用 Cloudflare 时再安装开发依赖：

```bash
npm ci
npm run dev
```

检查配置中的项目名称和账号目标，确认发布范围后执行 `npm run deploy`。它会发布到所选 Cloudflare 账号，与 GitHub Pages 工作流分开。凭证由本机登录或平台秘密管理提供，不写入源码。

</details>

## 一起补充练习

欢迎提交术语纠错、交互改进或独立编写的训练组。开始前阅读 [贡献指南](CONTRIBUTING.md) 和 [AGENTS.md](AGENTS.md)，在 PR 中说明实际验证结果及来源许可。

代码和仓库内独立编写的练习、合成示例采用 [MIT License](LICENSE)；软件依赖分别遵循各自许可证。
