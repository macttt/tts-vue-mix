# 通义千问 TTS 集成实施计划

## 项目概述

本分支需要集成通义千问（阿里云）TTS 服务作为新的语音合成源，以扩展现有 TTS-Vue 应用的功能。当前项目已支持三种 TTS API（Microsoft 免费试用、Edge TTS、Azure），需要添加第四种选项。

**开发者背景**：前端新手，资深 Java 后端开发工程师，第一次使用 TypeScript

**目标**：
- 实现通义千问 TTS 的声音列表获取和文本转语音功能
- 遵循现有架构模式，最小化对现有代码的影响
- 为前端新手开发者提供详细的 TypeScript 语法说明

---

## 实施进度总览

| 阶段 | 任务 | 状态 | 负责人 |
|------|------|------|--------|
| 第一阶段 | 创建类型定义文件 | ⏳ 待开始 | - |
| 第二阶段 | 创建通义千问 API 实现 | ⏳ 待开始 | - |
| 第三阶段 | 添加 IPC 通信处理器 | ⏳ 待开始 | - |
| 第四阶段 | 更新前端状态管理 | ⏳ 待开始 | - |
| 第五阶段 | 更新 UI 配置 | ⏳ 待开始 | - |
| 第六阶段 | 初始化默认配置 | ⏳ 待开始 | - |
| 第七阶段 | 声音列表处理（可选） | ⏳ 待开始 | - |
| 测试验证 | 功能测试 | ⏳ 待开始 | - |

**状态说明**：⏳ 待开始 | 🔄 进行中 | ✅ 已完成 | ❌ 失败/阻塞

---

## 第一阶段：创建类型定义文件

**状态**：⏳ 待开始

### 任务详情

**文件**：`src/types/qwenTTS.ts`（新建）

### TypeScript 语法说明

```typescript
// 接口（Interface）定义对象的结构
interface Voice {
  // 可选属性用 ? 标记
  voiceName?: string;
  voiceType?: string;
}

// 类型别名（Type Alias）给类型起名字
type VoiceList = Voice[];

// 联合类型（Union Type）可以是多个类型之一
type ApiStatus = 'pending' | 'success' | 'error';

// 泛型（Generics）提供类型参数
type ApiResponse<T> = {
  data: T;
  status: number;
  message: string;
};
```

### 需要定义的类型

- `QwenVoice` - 通义千问语音对象结构
- `QwenTTSConfig` - TTS 配置参数
- `QwenTTSResponse` - API 响应结构
- `UsageStats` - 用量统计结构（预留）

### 代码模板

```typescript
// src/types/qwenTTS.ts

/**
 * 通义千问语音对象
 */
export interface QwenVoice {
  voiceName: string;           // 语音名称
  voiceType: string;           // 语音类型
  language: string;            // 语言代码
  gender?: 'Male' | 'Female';  // 性别（可选）
  sampleRate?: number;         // 采样率（可选）
}

/**
 * 通义千问 TTS 配置参数
 */
export interface QwenTTSConfig {
  apiKey: string;              // API Key
  appKey?: string;             // App Key（可选）
  model: string;               // 模型名称
  format?: string;             // 音频格式（默认 mp3）
  sampleRate?: number;         // 采样率（默认 16000）
  volume?: number;             // 音量 0-100（默认 50）
  speechRate?: number;         // 语速 -500~500（默认 0）
  pitchRate?: number;          // 音调 -500~500（默认 0）
}

/**
 * 通义千问 TTS API 响应
 */
export interface QwenTTSResponse {
  success: boolean;
  data?: {
    audioBuffer: Buffer;       // 音频数据
    format: string;            // 音频格式
    sampleRate: number;        // 采样率
  };
  errorCode?: string;
  errorMessage?: string;
}

/**
 * 用量统计记录（预留）
 */
export interface UsageRecord {
  timestamp: number;           // 时间戳
  apiType: number;             // API 类型（4 = 通义千问）
  characterCount: number;      // 字符数
  duration?: number;           // 音频时长（秒）
  success: boolean;            // 是否成功
  errorMessage?: string;       // 错误信息
  model: string;               // 使用的模型
}

/**
 * 用量统计汇总（预留）
 */
export interface UsageStats {
  totalCalls: number;
  totalCharacters: number;
  totalDuration: number;
  successRate: number;
  dailyStats: Record<string, UsageRecord[]>;
}
```

### 检查清单

- [ ] 创建 `src/types/qwenTTS.ts` 文件
- [ ] 定义所有必要的接口和类型
- [ ] 添加详细的 JSDoc 注释
- [ ] 确保类型导出正确

---

## 第二阶段：创建通义千问 API 实现

**状态**：⏳ 待开始

### 任务详情

**文件**：`electron/utils/qwen-api.ts`（新建）

**参考文件**：`electron/utils/api.ts`（微软免费试用 API）

### TypeScript 语法说明

```typescript
// 函数参数和返回值类型注解
function functionName(param1: string, param2: number): boolean {
  return true;
}

// 箭头函数的类型注解
const arrowFunction = (param: string): void => {
  console.log(param);
};

// 异步函数的返回值类型是 Promise<T>
async function asyncFunction(): Promise<Buffer> {
  return Buffer.from('data');
}

// 类型断言（Type Assertion）
const value = someValue as string;

// 可选链操作符（Optional Chaining）
const name = user?.profile?.name;

// 空值合并操作符（Nullish Coalescing）
const count = input ?? 0;
```

### 实现内容

#### 1. 文本转语音接口

```typescript
// electron/utils/qwen-api.ts

import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import type { QwenTTSConfig, QwenTTSResponse } from '../../src/types/qwenTTS';
import logger from './log';

/**
 * 通义千问文本转语音
 * @param ssml - SSML 文本
 * @param config - TTS 配置
 * @returns Promise<Buffer> - 音频数据
 */
export const qwenTTSApi = async (
  text: string,
  config: QwenTTSConfig
): Promise<Buffer> => {
  const { apiKey, appKey, model, format = 'mp3', sampleRate = 16000,
          volume = 50, speechRate = 0, pitchRate = 0 } = config;

  try {
    // 构建请求参数
    const requestData = {
      text: text,
      appkey: appKey || apiKey,
      format: format,
      sample_rate: sampleRate,
      volume: volume,
      speech_rate: speechRate,
      pitch_rate: pitchRate,
      model: model
    };

    logger.info(`通义千问 TTS 请求：${JSON.stringify(requestData)}`);

    // 发送 HTTP POST 请求
    const response = await axios({
      method: 'POST',
      url: 'https://nls-gateway-cn-shanghai.aliyuncs.com/stream/v1/tts',
      headers: {
        'Content-Type': 'application/json',
        'X-NLS-Token': apiKey,
        'Request-ID': uuidv4()
      },
      data: requestData,
      responseType: 'arraybuffer'
    });

    logger.info(`通义千问 TTS 响应成功，数据大小：${response.data.byteLength} 字节`);
    return Buffer.from(response.data);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error(`通义千问 TTS 请求失败：${errorMessage}`);
    throw new Error(`通义千问 TTS 转换失败：${errorMessage}`);
  }
};
```

#### 2. 声音列表接口

```typescript
/**
 * 获取通义千问可用语音列表
 * @returns Promise<QwenVoice[]> - 语音列表
 */
export const qwenVoicesApi = async (): Promise<any[]> => {
  try {
    // 方式1：如果通义千问提供获取语音列表的 API
    const response = await axios({
      method: 'GET',
      url: 'https://nls-gateway-cn-shanghai.aliyuncs.com/voices',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    return response.data.voices || [];

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.warn(`获取通义千问语音列表失败，使用默认列表：${errorMessage}`);

    // 方式2：返回固定的语音列表
    return getDefaultQwenVoices();
  }
};

/**
 * 默认通义千问语音列表
 */
function getDefaultQwenVoices(): any[] {
  return [
    {
      voiceName: 'zhichu-v1',
      voiceType: 'zhichu',
      language: 'zh-CN',
      gender: 'Female',
      sampleRate: 16000,
      displayName: '知竹（女声）'
    },
    {
      voiceName: 'zhiqi-v1',
      voiceType: 'zhiqi',
      language: 'zh-CN',
      gender: 'Male',
      sampleRate: 16000,
      displayName: '知棋（男声）'
    }
    // 可根据通义千问官方文档添加更多语音
  ];
}
```

### 检查清单

- [ ] 创建 `electron/utils/qwen-api.ts` 文件
- [ ] 实现 `qwenTTSApi` 函数
- [ ] 实现 `qwenVoicesApi` 函数
- [ ] 添加错误处理和日志记录
- [ ] 测试 API 调用是否正常

---

## 第三阶段：添加 IPC 通信处理器

**状态**：⏳ 待开始

### 任务详情

**文件**：`electron/main/index.ts`（修改）

**参考位置**：第 187-195 行（azureApi 处理器之后）

### TypeScript 语法说明

```typescript
// Electron IPC 通信模式

// 主进程：注册处理器
ipcMain.handle(channelName, async (event, ...args) => {
  // 处理逻辑
  return result;
});

// 渲染进程：调用处理器
const result = await ipcRenderer.invoke(channelName, ...args);
```

### 实现内容

在 `electron/main/index.ts` 中导入新 API：

```typescript
// 文件顶部添加导入
import qwenApi from "../utils/qwen-api";
```

在 azureApi 处理器后添加（约第 195 行后）：

```typescript
// 通义千问 TTS 接口
ipcMain.handle("qwenApi", async (event, text, config) => {
  const res = qwenApi.qwenTTSApi(text, config);
  return res;
});

// 通义千问语音列表接口
ipcMain.handle("qwenVoices", async (event) => {
  const res = qwenApi.qwenVoicesApi();
  return res;
});
```

### 检查清单

- [ ] 导入 `qwen-api` 模块
- [ ] 添加 `qwenApi` IPC 处理器
- [ ] 添加 `qwenVoices` IPC 处理器
- [ ] 验证处理器注册成功

---

## 第四阶段：更新前端状态管理

**状态**：⏳ 待开始

### 任务详情

**文件**：
- `src/store/store.ts`（修改）
- `src/store/play.ts`（修改）

### TypeScript 语法说明

```typescript
// Pinia Store 定义

// state 定义
state: () => ({
  // 属性名: 类型 = 初始值
  config: {
    apiKey: '' as string,      // 类型断言
    model: 'sambert-zhichu-v1'
  }
})

// actions 定义
actions: {
  // 方法参数类型注解
  setApiKey(key: string): void {
    this.config.apiKey = key;
  }
}

// 导入类型
import type { QwenTTSConfig } from '@/types/qwenTTS';
```

### 4.1 修改 store.ts

#### 添加配置状态（约第 43-61 行）

```typescript
// src/store/store.ts

state: () => {
  return {
    // ... 现有 state
    config: {
      // ... 现有配置
      // 新增通义千问配置
      qwenApiKey: store.get('qwenApiKey', ''),
      qwenAppKey: store.get('qwenAppKey', ''),
      qwenModel: store.get('qwenModel', 'sambert-zhichu-v1'),
      qwenFormat: store.get('qwenFormat', 'mp3'),
      qwenSampleRate: store.get('qwenSampleRate', 16000)
    },
    // ...
  }
}
```

#### 添加配置保存方法（在 actions 中）

```typescript
// src/store/store.ts - actions

setQwenApiKey() {
  store.set('qwenApiKey', this.config.qwenApiKey);
},

setQwenAppKey() {
  store.set('qwenAppKey', this.config.qwenAppKey);
},

setQwenModel() {
  store.set('qwenModel', this.config.qwenModel);
},

setQwenFormat() {
  store.set('qwenFormat', this.config.qwenFormat);
},

setQwenSampleRate() {
  store.set('qwenSampleRate', this.config.qwenSampleRate);
}
```

### 4.2 修改 play.ts

#### 添加 API 调用分支（约第 54-63 行后）

```typescript
// src/store/play.ts - getTTSData 函数

if (api == 1) {
  const result = await retrySpeechInvocation(SSML, retryCount, retryInterval * 1000);
  return result;
} else if (api == 2) {
  const result = await ipcRenderer.invoke('edgeApi', SSML);
  return result;
} else if (api == 3) {
  const result = await ipcRenderer.invoke('azureApi', SSML, key, region);
  return result;
} else if (api == 4) {
  // 通义千问 TTS
  const config = {
    apiKey: this.config.qwenApiKey || this.config.qwenAppKey,
    appKey: this.config.qwenAppKey,
    model: this.config.qwenModel,
    format: this.config.qwenFormat,
    sampleRate: this.config.qwenSampleRate
  };
  const result = await ipcRenderer.invoke('qwenApi', SSML, config);
  return result;
}
```

### 检查清单

- [ ] 在 store.ts 中添加通义千问配置状态
- [ ] 在 store.ts 中添加配置保存方法
- [ ] 在 play.ts 中添加 api == 4 的分支
- [ ] 验证类型定义正确

---

## 第五阶段：更新 UI 配置

**状态**：⏳ 待开始

### 任务详情

**文件**：`src/components/main/options-config.ts`（修改）

**参考位置**：第 48-61 行（apiSelect 数组）

### 实现内容

在 `apiSelect` 数组中添加新选项：

```typescript
// src/components/main/options-config.ts

const apiSelect = [
  {
    value: 1,
    label: 'Microsoft Speech API'
  },
  {
    value: 2,
    label: 'Edge Speech API'
  },
  {
    value: 3,
    label: 'Azure Speech API'
  },
  {
    value: 4,
    label: '通义千问 TTS'  // 新增
  }
]
```

### 检查清单

- [ ] 添加通义千问 TTS 选项到 apiSelect
- [ ] 验证下拉菜单显示正常

---

## 第六阶段：初始化默认配置

**状态**：⏳ 待开始

### 任务详情

**文件**：`src/global/initLocalStore.ts`（修改）

**参考位置**：第 52-84 行（默认配置初始化）

### 实现内容

在现有配置初始化后添加（约第 84 行后）：

```typescript
// src/global/initLocalStore.ts

if (!store.has('qwenApiKey')) {
  store.set('qwenApiKey', '');
}
if (!store.has('qwenAppKey')) {
  store.set('qwenAppKey', '');
}
if (!store.has('qwenModel')) {
  store.set('qwenModel', 'sambert-zhichu-v1');
}
if (!store.has('qwenFormat')) {
  store.set('qwenFormat', 'mp3');
}
if (!store.has('qwenSampleRate')) {
  store.set('qwenSampleRate', 16000);
}
```

### 检查清单

- [ ] 添加通义千问默认配置初始化
- [ ] 验证配置首次运行时正确初始化

---

## 第七阶段：声音列表处理（可选）

**状态**：⏳ 待开始

### 任务详情

**文件**：`src/global/qwen-voices.ts`（新建，可选）

### 说明

如果通义千问有固定的语音列表，可以创建类似 `voices.ts` 的文件。如果需要动态获取，则在 `src/components/main/options-config.ts` 中参考现有的 `findVoicesByLocaleName` 模式。

### 检查清单

- [ ] 决定使用固定列表还是动态获取
- [ ] 如需固定列表，创建 qwen-voices.ts 文件
- [ ] 如需动态获取，修改 options-config.ts

---

## 用量统计设计（预留扩展）

**状态**：⏳ 待开始（暂不实现，仅设计）

### 数据结构

```typescript
// 用量记录
interface UsageRecord {
  timestamp: number;      // 时间戳
  apiType: number;        // API 类型（4 = 通义千问）
  characterCount: number; // 字符数
  duration?: number;      // 音频时长（秒）
  success: boolean;       // 是否成功
  errorMessage?: string;  // 错误信息
  model: string;          // 使用的模型
}

// 用量汇总
interface UsageStats {
  totalCalls: number;
  totalCharacters: number;
  totalDuration: number;
  successRate: number;
  dailyStats: Record<string, UsageRecord[]>;
}
```

### 存储方案

使用 `electron-store` 存储：

```typescript
// 初始化
store.set('usageStats', {
  totalCalls: 0,
  totalCharacters: 0,
  totalDuration: 0,
  successRate: 1.0,
  dailyStats: {}
});

// 记录用量（预留扩展点）
// 在 src/store/store.ts 的 start() 方法中
recordUsage(apiType, characterCount, success, model) {
  const stats = store.get('usageStats');
  stats.totalCalls++;
  stats.totalCharacters += characterCount;
  // ... 更多统计逻辑
  store.set('usageStats', stats);
}
```

### 检查清单

- [ ] 设计数据结构
- [ ] 设计存储方案
- [ ] 在代码中预留扩展点
- [ ] ⏸️ 暂不实现具体功能

---

## TypeScript 开发者快速参考

### 基础类型

```typescript
// 原始类型
let str: string = "hello";
let num: number = 123;
let bool: boolean = true;
let arr: string[] = ["a", "b"];
let obj: { name: string } = { name: "test" };

// any 类型（慎用，尽量明确类型）
let anything: any = "could be anything";

// unknown 类型（更安全的 any）
let value: unknown = getValue();
if (typeof value === 'string') {
  console.log(value.toUpperCase()); // TypeScript 知道这里 value 是 string
}
```

### 函数类型

```typescript
// 函数声明
function greet(name: string): string {
  return `Hello ${name}`;
}

// 箭头函数
const add = (a: number, b: number): number => a + b;

// 可选参数
function log(message: string, level?: string) {
  console.log(message, level || 'info');
}

// 默认参数
function fetch(url: string, timeout: number = 5000) {
  // ...
}

// 异步函数
async function fetchData(): Promise<Data> {
  return await api.get();
}

// void 类型（无返回值）
function noReturn(): void {
  console.log('nothing to return');
}
```

### 接口和类型别名

```typescript
// 接口（Interface）- 推荐用于对象结构
interface User {
  id: number;
  name: string;
  email?: string;           // 可选属性
  readonly createdAt: Date; // 只读属性
}

// 类型别名（Type Alias）- 推荐用于联合类型、泛型
type ID = number | string;
type Callback = (data: string) => void;

// 联合类型
type Status = 'pending' | 'success' | 'error';

// 交叉类型
type UserWithTimestamp = User & { timestamp: number };
```

### 类型断言

```typescript
// as 语法（推荐）
const input = getValue() as string;
const element = document.getElementById('app') as HTMLElement;

// 尖括号语法（JSX 中不可用）
const value = <string>getValue();

// 非空断言（确定值不为 null/undefined）
function processValue(value: string | null) {
  console.log(value!.toLowerCase()); // ! 表示确定 value 不为 null
}
```

### 泛型

```typescript
// 泛型函数
const identity = <T>(arg: T): T => arg;

// 泛型接口
interface Box<T> {
  value: T;
}

// 泛型约束
interface Lengthwise {
  length: number;
}

function logLength<T extends Lengthwise>(arg: T): void {
  console.log(arg.length);
}
```

### 导入导出

```typescript
// 默认导出
export default function() {}

// 命名导出
export const PI = 3.14;
export interface User {}

// 导入
import utils from './utils';                    // 默认导入
import { User, PI } from './types';              // 命名导入
import { User as U } from './types';             // 别名导入
import type { Config } from './config';          // 仅导入类型
import * as types from './types';                // 命名空间导入
```

### 实用工具类型

```typescript
// Partial - 所有属性变为可选
type PartialUser = Partial<User>;

// Required - 所有属性变为必需
type RequiredUser = Required<User>;

// Readonly - 所有属性变为只读
type ReadonlyUser = Readonly<User>;

// Pick - 选择部分属性
type UserPreview = Pick<User, 'name' | 'email'>;

// Omit - 排除部分属性
type UserWithoutPassword = Omit<User, 'password'>;

// Record - 构建对象类型
type UserMap = Record<string, User>;
```

---

## 关键文件清单

### 新建文件

| 文件路径 | 说明 | 优先级 |
|---------|------|--------|
| `src/types/qwenTTS.ts` | TypeScript 类型定义 | 高 |
| `electron/utils/qwen-api.ts` | 通义千问 API 实现 | 高 |
| `src/global/qwen-voices.ts` | 语音列表（可选） | 中 |

### 修改文件

| 文件路径 | 修改位置 | 说明 |
|---------|---------|------|
| `electron/main/index.ts` | ~第195行后 | 添加 IPC 处理器 |
| `src/store/store.ts` | ~第43-61行 | 添加配置状态 |
| `src/store/play.ts` | ~第54-63行 | 添加 API 调用 |
| `src/components/main/options-config.ts` | ~第61行 | 添加 API 选项 |
| `src/global/initLocalStore.ts` | ~第84行后 | 初始化配置 |

---

## 验证测试计划

**状态**：⏳ 待开始

### 测试用例

| 测试项 | 测试内容 | 预期结果 | 状态 |
|-------|---------|---------|------|
| 配置测试 | 在设置页面输入通义千问 API Key | 配置正确保存到 electron-store | ⏳ |
| 声音列表测试 | 切换到通义千问 API，查看语音列表 | 语音列表正确显示 | ⏳ |
| 单文本转换测试 | 输入测试文本，点击转换 | 正确生成音频 | ⏳ |
| 批量转换测试 | 添加多个文本文件，执行批量转换 | 所有文件正确处理 | ⏳ |
| 错误处理测试 | 使用无效的 API Key | 显示友好错误提示 | ⏳ |
| 跨平台测试 | 在不同操作系统上测试 | 音频格式兼容 | ⏳ |

### 测试步骤详解

#### 1. 配置测试
```bash
# 启动应用
npm run dev

# 操作步骤
1. 打开设置页面
2. 选择通义千问 TTS API
3. 输入有效的 API Key
4. 保存配置
5. 检查 ~/Library/Application Support/tts-vue/config.json （Mac）
   或 C:\Users\用户名\AppData\Roaming\tts-vue\config.json （Windows）
```

#### 2. 单文本转换测试
```
输入：你好，这是一个测试。
预期：生成音频文件并可播放
```

#### 3. 错误处理测试
```
输入：无效的 API Key
预期：显示 "通义千问 TTS 转换失败：认证失败" 等提示
```

### 检查清单

- [ ] 所有测试用例通过
- [ ] 错误提示友好清晰
- [ ] 日志记录完整
- [ ] 跨平台兼容性验证

---

## 附录：通义千问 API 参考文档

### API 端点

```
文本转语音：POST https://nls-gateway-cn-shanghai.aliyuncs.com/stream/v1/tts
语音列表：GET https://nls-gateway-cn-shanghai.aliyuncs.com/voices
```

### 认证方式

```typescript
headers: {
  'X-NLS-Token': '<your-api-key>',
  'Content-Type': 'application/json'
}
```

### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| text | string | 是 | 要转换的文本 |
| appkey | string | 是 | 应用密钥 |
| format | string | 否 | 音频格式（默认 mp3） |
| sample_rate | number | 否 | 采样率（默认 16000） |
| volume | number | 否 | 音量 0-100（默认 50） |
| speech_rate | number | 否 | 语速 -500~500（默认 0） |
| pitch_rate | number | 否 | 音调 -500~500（默认 0） |
| model | string | 否 | 模型名称 |

### 支持的模型

- `sambert-zhichu-v1` - 知竹（女声）
- `sambert-zhiqi-v1` - 知棋（男声）
- 更多模型请参考官方文档

---

## 更新日志

| 日期 | 更新内容 | 更新人 |
|------|---------|--------|
| 2025-03-30 | 创建初始计划文档 | Claude |

---

**文档版本**: 1.0
**最后更新**: 2025-03-30
**项目路径**: `/Users/chenxiao/GithubProjects/tts-vue-mix`
