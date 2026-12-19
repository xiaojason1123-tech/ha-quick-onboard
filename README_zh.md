# Quick Onboard（设备快录）— Home Assistant 开源集成

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[English Documentation (README.md)](README.md)

**Quick Onboard（设备快录）** 是一款零外部依赖、移动端优先的 Home Assistant 自定义集成。安装后在 HA 侧边栏注册原生管理员工作台，让你拿着手机绕屋一圈，**默认零 AI Token、零跳页**，极速完成上百台智能设备的认亲、巡房分房、智能命名与批量整理、全屋体检一键修复、Assist 语音暴露管控与 `devices.yaml` 双向台账同步。

无需额外部署 Docker 容器，无需申请长期访问令牌，无需前端打包构建，无需编辑 `configuration.yaml`，卸载即干净移除侧边栏。

---

## 核心特性

- **100% 原生通用、零私人硬编码**：直接通过 HA 原生 WebSocket 读写当前实例的楼层（Floor）、房间（Area）、标签（Label）、设备、实体与 Assist 暴露注册表，任何家庭开箱即用。
- **混合智能引擎（默认零 Token 本地智能 + 可选纯前端 HA AI 润色）**：
  - **本地静默预填**：打开待整理设备自动推断品类、学习你的**同型号命名与标签习惯**、按房间自动顺延序号（如 `客厅射灯 1 → 2 → 3`）、匹配现有标签与 Assist 默认策略，并配备双语词典 + 汉字拼音兜底生成规范防重名 `entity_id`；顶部提供一键 **「还原原值」**。
  - **按需 AI 润色（`✨ AI 建议` / `✨ 批量 AI 润色`）**：纯前端自动发现你已在 HA 配置好的 Conversation / LLM Agent（如 OpenAI、Gemini、Anthropic、Ollama），先展示**前后 Diff 对比预览**并由你勾选确认，绝不私自篡改。
- **巡房锁定模式 + 多选批量工作台 + 精简分层编辑器**：
  - **巡房模式**：顶部一键锁定当前所在房间，打开任意待整理设备或实时监听触发的设备自动预选该房、加前缀并顺延序号。
  - **多选批量操作栏**：支持卡片多选、按分组全选，底部吸底操作栏一键批量分房、批量加/删标签、批量开关 Assist、批量隐藏 Identify 按钮或批量 AI 润色。
  - **精简分层编辑器**：单功能待整理设备默认精简视图（仅房间 + 名称 + 标签 + Assist），1–2 次点击即可保存；点一次展开 `entity_id`、口语别名与全部实体进阶设置。
- **绕屋极速认亲 + 防误断电双保险**：
  - **灯具连刷**：`[⚡ 亮 3s]` 记忆原状态与亮度并自动复原，底部提供 **`[⚡ 保存并闪下一盏]`** 连刷按钮。
  - **窗帘微动 / Identify 无损识别**：窗帘 ±15% 微动回位；Identify 按钮一键触发且保存默认自动隐藏。
  - **开关/插座防线**：`[⚠️ 试切 2s]` 强制二次安全确认，并支持一键 **`🛡️ 常供电保护`**（隐藏 + 关 Assist + 匹配常供电标签 + 取消离家/睡眠必关标签）。
  - **实时事件捕捉（`📡 实时监听`）**：订阅 `state_changed`，按无线开关、翻魔方或触发传感器 0.1 秒置顶高亮。
- **全屋智能体检 + 会话撤销 + 房间/楼层分组管理**：
  - **智能体检（6 类规则）**：自动扫描误暴露 Assist 的危险/诊断实体、未隐藏 Identify 按钮、冗余后缀名、重名设备、低电量（`<20%`）与离线设备，支持**一键修复**。
  - **会话级撤销（20 步）**：单台保存、批量修改、体检修复或 YAML 导入均支持一键回滚（含反向恢复 `entity_id` 重命名）。
  - **房间/楼层分组与管理**：支持按房间/楼层或按型号分组，站内原地新建、编辑（含楼层分配）与带影响统计二次确认的删除房间/标签。
- **YAML 双向同步（导出 + 导入 Diff 回写）**：
  - 一键导出标准 `devices.yaml` 纳入 Git 管理，也支持粘贴/上传 `devices.yaml` 逐字段 Diff 预览并选择性回写到 HA（`entity_id` 变更默认不勾选防断链）。

---

## 环境要求

- Home Assistant Core **2025.1.0** 及以上版本。
- 管理员账号权限（默认仅管理员可见，可在集成选项中调整）。

---

## 安装方式

### 方式一：通过 HACS 自定义仓库安装（推荐）

1. 打开 Home Assistant 中的 **HACS**。
2. 点击右上角 `⋮` 菜单 → **自定义存储库（Custom repositories）**。
3. 填入仓库地址：`https://github.com/xiaojason1123-tech/ha-quick-onboard`
4. 类别选择 **集成（Integration）** → 点击 **添加**。
5. 搜索 **Quick Onboard** 并下载，重启 Home Assistant。
6. 进入 **设置 → 设备与服务 → + 添加集成 → 搜索 Quick Onboard** 完成添加。

### 方式二：手动安装

1. 将本仓库中的 `custom_components/quick_onboard` 目录复制到你的 HA 配置目录：`/config/custom_components/quick_onboard`。
2. 重启 Home Assistant。
3. 进入 **设置 → 设备与服务 → + 添加集成 → Quick Onboard**。

---

## 集成选项配置

添加集成后，可在集成卡片点击 **配置（Configure）** 实时热更新以下参数（无需重启 HA）：

- **侧边栏标题**（中文 HA 默认为 `设备快录`，英文默认为 `Quick Onboard`）
- **侧边栏图标**（默认 `mdi:lightning-bolt-circle`）
- **仅管理员可见**（默认开启）
- **闪灯持续秒数**（`1–15` 秒，默认 `3` 秒）

---

## 本地无 HA 预览与测试

项目自带内置完整仿真设备、楼层、模拟 AI Agent 与体检用例的本地预览页，无需连接真实 HA 即可体验全部交互：

```bash
cd ha-quick-onboard
python3 -m http.server 8181
# 在浏览器打开 http://localhost:8181/tests/mock_preview.html
```

运行全量自动化测试与所有前端模块语法检查：

```bash
python3 -m unittest discover -s tests -v
for f in custom_components/quick_onboard/frontend/*.js; do node --check "$f"; done
node --test tests/test_frontend_modules.mjs
```

---

## 开源协议

基于 [MIT License](LICENSE) 开源。
