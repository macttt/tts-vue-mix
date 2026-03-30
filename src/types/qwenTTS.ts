/**
 * 通义千问 TTS 类型定义
 *
 * 本文件定义了通义千问（阿里云）语音合成服务的 TypeScript 类型接口
 *
 * TypeScript 语法说明：
 * - interface: 接口，定义对象的结构
 * - ?: 可选属性标记
 * - type: 类型别名，给类型起名字
 * - []: 数组类型
 * - Record<K, V>: 键值对对象类型
 */

/**
 * 通义千问语音对象
 *
 * 描述一个可用的语音及其属性
 */
export interface QwenVoice {
  /** 语音名称，如 'zhichu-v1' */
  voiceName: string

  /** 语音类型，如 'zhichu' */
  voiceType: string

  /** 语言代码，如 'zh-CN' */
  language: string

  /** 性别（可选） */
  gender?: 'Male' | 'Female'

  /** 采样率（可选），如 16000 */
  sampleRate?: number

  /** 显示名称（可选），如 '知竹（女声）' */
  displayName?: string

  /** 语音描述（可选） */
  description?: string
}

/**
 * 通义千问 TTS 配置参数
 *
 * 用于调用 TTS API 的配置项
 */
export interface QwenTTSConfig {
  /** API Key 或 Token */
  apiKey: string

  /** App Key（可选） */
  appKey?: string

  /** 模型名称，默认 'sambert-zhichu-v1' */
  model: string

  /** 音频格式（可选），默认 'mp3' */
  format?: 'mp3' | 'wav' | 'pcm'

  /** 采样率（可选），默认 16000 */
  sampleRate?: number

  /** 音量 0-100（可选），默认 50 */
  volume?: number

  /** 语速 -500~500（可选），默认 0 */
  speechRate?: number

  /** 音调 -500~500（可选），默认 0 */
  pitchRate?: number
}

/**
 * 通义千问 TTS API 响应
 *
 * API 调用成功或失败的响应结构
 */
export interface QwenTTSResponse {
  /** 是否成功 */
  success: boolean

  /** 响应数据（成功时） */
  data?: {
    /** 音频二进制数据 */
    audioBuffer: any // Buffer 类型（Node.js）

    /** 音频格式 */
    format: string

    /** 采样率 */
    sampleRate: number

    /** 音频时长（秒，可选） */
    duration?: number
  }

  /** 错误代码（失败时） */
  errorCode?: string

  /** 错误信息（失败时） */
  errorMessage?: string
}

/**
 * 用量统计记录（预留扩展）
 *
 * 记录每次 TTS 调用的详细信息，用于后续统计分析
 */
export interface UsageRecord {
  /** 时间戳 */
  timestamp: number

  /** API 类型（4 = 通义千问） */
  apiType: number

  /** 字符数 */
  characterCount: number

  /** 音频时长（秒，可选） */
  duration?: number

  /** 是否成功 */
  success: boolean

  /** 错误信息（可选） */
  errorMessage?: string

  /** 使用的模型 */
  model: string

  /** 请求 ID（可选） */
  requestId?: string
}

/**
 * 用量统计汇总（预留扩展）
 *
 * 汇总的用量统计数据
 */
export interface UsageStats {
  /** 总调用次数 */
  totalCalls: number

  /** 总字符数 */
  totalCharacters: number

  /** 总音频时长（秒） */
  totalDuration: number

  /** 成功率 0-1 */
  successRate: number

  /** 按日期分组的统计 */
  dailyStats: Record<string, UsageRecord[]>
}

/**
 * 通义千问 API 错误类型
 *
 * 定义可能的错误代码
 */
export type QwenApiErrorCode =
  | 'INVALID_API_KEY'
  | 'INVALID_REQUEST'
  | 'RATE_LIMIT_EXCEEDED'
  | 'QUOTA_EXCEEDED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR'

/**
 * 通义千问语音合成请求参数
 *
 * 发送到 API 的完整请求参数
 */
export interface QwenTTSRequest {
  /** 要转换的文本 */
  text: string

  /** 应用密钥 */
  appkey: string

  /** 音频格式 */
  format: string

  /** 采样率 */
  sample_rate: number

  /** 音量 */
  volume: number

  /** 语速 */
  speech_rate: number

  /** 音调 */
  pitch_rate: number

  /** 模型名称 */
  model: string
}
