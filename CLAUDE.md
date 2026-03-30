# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

TTS-Vue 是一个微软语音合成工具，使用 Electron + Vue 3 + ElementPlus + Vite 构建。提供三种 TTS API 选项：
1. 微软免费试用 API（默认）
2. 微软 Edge TTS（通过 WebSocket）
3. Azure 认知服务（需要 API 密钥）

## 开发命令

```bash
# 开发模式
npm run dev

# 生产构建（运行 TypeScript 检查、Vite 构建和 electron-builder）
npm run build

# 使用 Prettier 格式化代码
npm run format
```

**Node.js 要求**: >=14.17.0

## 项目架构

### 构建系统
- **Vite** 处理前端构建，开发服务器运行在 `127.0.0.1:3344`
- **electron-builder** 打包应用
- 构建流程：`vue-tsc`（类型检查）→ `vite build` → `electron-builder`

### 目录结构
```
src/
├── components/      # Vue 组件，按功能分类
│   ├── aside/       # 侧边栏导航组件
│   ├── configpage/  # 设置/配置页面组件
│   ├── footer/      # 底部组件
│   ├── header/      # 头部组件
│   └── main/        # 主内容区域组件
├── assets/i18n/     # 国际化（vue-i18n）
├── global/          # 全局注册（Element Plus、本地存储初始化）
│   └── voices.ts    # 语音数据文件（约 800KB）
├── store/           # Pinia 状态管理
│   ├── store.ts     # 主存储，包含 TTS 逻辑
│   └── play.ts      # TTS API 编排
├── types/           # TypeScript 类型定义
├── App.vue          # 根组件
└── main.ts          # Vue 应用入口

electron/
├── main/
│   └── index.ts     # Electron 主进程（IPC 处理、窗口管理）
├── preload/
│   └── index.ts     # 预加载脚本
└── utils/           # 后端工具
    ├── api.ts       # 微软免费试用 API 实现
    ├── edge-api.ts  # Edge TTS WebSocket 实现
    ├── azure-api.ts # Azure 认知服务实现
    ├── gpt-api.ts   # OpenAI GPT 集成
    └── log.ts       # 日志工具
```

### 状态管理（Pinia）
- 主存储：`src/store/store.ts` - `useTtsStore()`
- 存储内容：输入文本、表单配置、表格数据（批量处理）、设置
- 使用 `electron-store` 进行持久化配置

### IPC 通信
渲染进程通过 `ipcRenderer.invoke()` 与主进程通信：
- `speech` - 微软免费试用 TTS
- `voices` - 获取可用语音
- `edgeApi` - Edge TTS
- `azureApi` - Azure TTS（需要密钥/区域）
- `promptGPT` - OpenAI GPT 请求
- `openFolderSelector`、`openLogs`、`showItemInFolder` 等

### 路径别名
- `@` → `./src`
- `@components` → `./src/components`

## 关键技术细节

### 文本分块
对于微软免费试用 API（api=1），超过 400 字符的文本会自动在标点符号（，。？,.? \n）处分割成约 300 字符的块。

### 音频格式支持
- 默认：MP3 输出
- 可选：通过 FFmpeg 转换为 WAV/PCM（使用 `fluent-ffmpeg`）
- 开发环境和生产环境的 FFmpeg 路径处理不同（asar 解包）

### 窗口配置
- 无边框、透明窗口
- 通过 IPC 实现自定义窗口控制（最小化、最大化、关闭）
- 为兼容性禁用了硬件加速

### 国际化
使用 `vue-i18n`，语言环境存储在 electron-store 中。见 `src/assets/i18n/i18n.ts`。

## 常见模式

修改 TTS 功能时，通常需要更新：
1. `src/store/store.ts` - 核心业务逻辑和状态
2. `src/store/play.ts` - API 编排层
3. `electron/utils/` - 后端 API 实现
4. Electron 主进程 IPC 处理器 `electron/main/index.ts`

应用使用"配置预设"系统 - 语音设置保存为命名配置（默认："默认"），可以保存和切换。

## 开发者介绍
本次的新分支开发者是一位前端新手，之前是资深Java后端开发工程师，这次是第一次用TS语言开发新项目，在项目推进时，需要同时对TS的一些语法和使用做说明，以便开发者能够熟悉TS的开发环境
