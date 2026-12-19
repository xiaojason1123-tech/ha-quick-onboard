# Quick Onboard（设备快录）— Home Assistant 开源集成

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[English Documentation (README.md)](README.md)

**Quick Onboard（设备快录）** 是一款零外部依赖、移动端优先的 Home Assistant 自定义集成。安装后在 HA 侧边栏注册原生管理员工作台，让你拿着手机绕屋一圈，**零 AI Token、零跳页**，极速完成上百台智能设备的认亲、分房、规范命名、打标签、Assist 语音暴露管控与 `devices.yaml` 台账导出。

无需额外部署 Docker 容器，无需申请长期访问令牌，无需编辑 `configuration.yaml`，卸载即干净移除侧边栏。

---

## 核心特性

- **100% 原生通用、零私人硬编码**：通过 HA 原生 WebSocket 实时读写当前实例的房间（Area）、标签（Label）、设备、实体与 Assist 暴露注册表，任何家庭开箱即用。
- **站内快捷新建房间 & 标签**：认亲过程中随时点击 **`+ 房间`** / **`+ 标签`** 原地补齐并自动选中，彻底告别在设置页之间来回跳转。
- **绕屋极速认亲 + 开关防误断电双保险**：
  - **灯具连刷**：`[⚡ 亮 3s]` 自动记录原状态与亮度，点亮/闪烁后自动复原；编辑器底部提供 **`[⚡ 保存并闪下一盏]`** 联动作业按钮，一路连刷不用回头！
  - **窗帘微动**：`[🪟 微动]` 控制窗帘轻移 ±15% 并在 4 秒后自动回位。
  - **无损识别**：具备 `Identify` 按钮的设备优先展示 `[🔔 识别]`，保存时默认自动隐藏识别按钮保持整洁。
  - **开关/插座安全防线**：试切通断按钮标黄警示 **`[⚠️ 试切 2s]`** 且**强制二次确认**，提醒确认未接入路由器、NAS、网关或常供电智能灯，严防误断电。
- **实时事件捕捉器（`📡 实时监听`）**：订阅 `state_changed` 事件，走到任何无线开关、魔方、门磁或人体传感器前按一下/翻一下，0.1 秒置顶高亮并弹出 `[立即编辑]`。
- **`entity_id` 智能生成、防重名与老设备锁保护**：
  - **待整理设备**自动启用 `英文语义词典` 生成规范 `entity_id`（支持切换 `保留原 ID` / `手动编辑`），并自动扫描全屋注册表防重名（自动追加 `_2`、`_3`）。
  - **已整理设备**默认**锁定原 `entity_id`（`🔒`）**，解锁前明确提示“修改 `entity_id` 不会自动更新已有自动化与仪表盘”，避免误改断链。
  - **防重复命名**：单功能设备默认主实体留空继承设备名，告别“书房灯带 Lightbulb”式冗余显示。
- **Assist 语音/AI 暴露 + 一键「🛡️ 常供电保护」三合一**：
  - 每条实体行自带 `🎙️ Assist 语音/AI` 开关，一站控制哪些实体暴露给语音助手和 LLM。
  - 针对墙壁开关的智能灯常供电继电器，一键点击 **`🛡️ 常供电保护`** 同步完成：**隐藏实体 + 关闭 Assist 暴露 + 自动勾选「常供电/保护」类标签 + 取消「离家/睡眠必关」类标签**。
- **按网关/型号分组 + 一键导出 `devices.yaml`**：
  - 支持按 `待整理 / 已整理 / 全部`、按 `集成或网关`（完美适配“接入 1 个网关清零 1 个”）、按 `型号分组` 筛选，默认隐藏系统/虚拟设备。
  - 一键预览、复制或下载标准 `devices.yaml`，方便纳入 Git 进行全屋资产台账管理。

---

## 环境要求

- Home Assistant Core **2025.1.0** 及以上版本。
- 管理员账号权限（默认仅管理员可见，可在集成选项中调整）。

---

## 安装方式

### 方式一：通过 HACS 自定义仓库安装（推荐）

1. 打开 Home Assistant 中的 **HACS**。
2. 点击右上角 `⋮` 菜单 → **自定义存储库（Custom repositories）**。
3. 填入仓库地址：`https://github.com/YOUR_GITHUB_USERNAME/ha-quick-onboard`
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

项目自带内置 10 台仿真设备的本地预览页，无需连接真实 HA 即可体验全部交互：

```bash
cd ha-quick-onboard
python3 -m http.server 8181
# 在浏览器打开 http://localhost:8181/tests/mock_preview.html
```

运行自动化测试与前端语法检查：

```bash
python3 -m pytest -v
node --check custom_components/quick_onboard/frontend/quick-onboard-panel.js
```

---

## 开源协议

基于 [MIT License](LICENSE) 开源。
