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
  - **本地静默预填**：自动推断设备品类（支持 Matter 墙壁开关、智慧面板、热水器与加湿器）、学习**同型号命名/空格习惯（如 `射灯1` vs `射灯 1`）与标签偏好**、按房间自动顺延序号、匹配现有标签与安全 Assist 策略（自动跳过墙开继电器），并配备扩充双语词典 + 汉字拼音兜底 + 去重防撞生成规范 `entity_id`；顶部一键 **「还原原值」**。
  - **按需 AI 润色（`✨ AI 建议` / `✨ 批量 AI 润色`）**：纯前端发现 HA 内已配置的 Conversation / LLM Agent，自动注入设备角色、同房已有设备示例与继电器安全标记，先展示**前后 Diff 预览**并勾选确认后再应用。
- **巡房模式 + 父网关筛选 + 实体级批量工作台 + 多实体编辑器**：
  - **巡房模式与父网关筛选**：顶部锁定当前房间；支持按**父网关/网桥（`via_device_id`）**、集成或型号筛选，支持按待整理优先/未分房置顶/名称排序；自动识别网桥设备与更多虚拟集成。
  - **多选批量操作栏**：一键批量分房、**实体级安全批量打标**（默认作用于主控实体并自动跳过常供电保护项，亦可选设备级）、**批量顺序命名**（`{n}` 模板实时预览 + 可选全局防撞 `entity_id` 同步）、批量开关 Assist、隐藏识别键或批量 AI 润色。
  - **精简分层 + 复杂设备多实体治理**：单功能设备默认精简视图；超过 6 个实体的复杂设备自动开启分类筛选胶囊、实体搜索与**一键隐藏非核心实体**；`event` 按键实体支持一键填**左键/中键/右键/单键**；换房后名称前缀错位自动弹出**一键替换房间前缀**；支持站内直接**停用幽灵/迁移残留设备**（可撤销）。
- **绕屋极速认亲 + Matter 墙壁开关继电器安全防线**：
  - **灯具连刷**：`[⚡ 亮 3s]` 记忆状态与亮度并自动复原，新增 **`[📌 常亮定位]`**（保存/跳过/关窗自动复原）以及 **`[⏭ 跳过并闪下一盏]`** 与 **`[⚡ 保存并闪下一盏]`**。
  - **Matter 墙壁开关 / 智慧面板防线**：自动识别 Matter 桥接的 `onoff`-only `light.*` 继电器，杜绝误闪断电，提供二次确认 **`[⚠️ 试切]`**、**`🛡️ 一键保护全部继电器`**（隐藏 + 关语音 + 挂常供电标签 + 清离家/睡眠必关）以及实时按物理键高亮定位（完整汉化 Matter `initial_press`/`multi_press_*` 事件）。
  - **窗帘微动 / Identify 无损识别 / 实时事件捕捉（`📡 实时监听`）**：窗帘 ±15% 微动回位；Identify 按钮保存默认自动隐藏；按无线开关或传感器 0.1 秒置顶高亮。
- **9 项全屋智能体检 + 会话撤销 + 房间/楼层/温湿度绑定管理**：
  - **智能体检（9 类规则）**：新增**常供电继电器保护冲突/未隐藏（一键修复）**、**跨房名称前缀错位**以及**长期 `unknown` 迁移幽灵开关检测**，覆盖 Assist 误暴露、未隐藏识别键、冗余后缀、重名、低电量与离线设备。
  - **会话级撤销（20 步）**：单台保存、停用设备、批量打标/重命名、体检修复或 YAML 导入均可一键回滚（含反向恢复 `entity_id` 与重新启用设备）。
  - **房间/楼层/温湿度管理**：支持按房间/楼层或型号分组，站内原地新建、编辑（含楼层与默认温/湿度传感器绑定）与带影响统计确认的删除房间/标签。
- **YAML 双向同步（导出 + 导入 Diff 回写）**：
  - 一键导出标准 `devices.yaml` 纳入 Git 管理，也支持粘贴/上传 `devices.yaml`（兼容标准导出及 `name_zh`/`room_slug` 台账格式）逐字段 Diff 预览并选择性回写到 HA（`entity_id` 变更默认锁定防断链）。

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
