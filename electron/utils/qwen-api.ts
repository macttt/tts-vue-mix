/**
 * 通义千问 TTS API 实现
 *
 * 本文件实现通义千问（阿里云）语音合成服务的 API 调用
 *
 * 技术要点：
 * - 使用 axios 发送 HTTP POST 请求
 * - 返回 Promise<Buffer> 格式的音频数据
 * - 支持 TTS 转换和获取语音列表
 * - 完整的错误处理和日志记录
 */

const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
import logger from "./log";

/**
 * 通义千问文本转语音
 *
 * @param text - 要转换的文本内容
 * @param config - TTS 配置对象
 * @returns Promise<Buffer> - 音频数据的 Buffer
 *
 * TypeScript 语法说明：
 * - async/await: 异步函数语法
 * - Promise<T>: 泛型，指定返回值类型
 * - ?: 可选参数
 * - object destructuring: 对象解构赋值 { apiKey } = config
 */
export const qwenTTSApi = async (
  text: string,
  config: any
): Promise<Buffer> => {
  // 对象解构赋值，设置默认值
  // 如果 config 中没有该属性，则使用默认值
  const {
    apiKey = "",
    appKey = "",
    model = "sambert-zhichu-v1",
    format = "mp3",
    sampleRate = 16000,
    volume = 50,
    speechRate = 0,
    pitchRate = 0
  } = config;

  try {
    // 构建请求参数对象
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

    logger.info(`通义千问 TTS 请求：${JSON.stringify({
      ...requestData,
      appkey: "***" // 隐藏密钥
    })}`);

    // 发送 HTTP POST 请求
    // axios 配置对象
    const axiosConfig = {
      method: "post",
      url: "https://nls-gateway-cn-shanghai.aliyuncs.com/stream/v1/tts",
      responseType: "arraybuffer", // 重要：指定响应类型为二进制数据
      headers: {
        "Content-Type": "application/json",
        "X-NLS-Token": apiKey,
        "Request-ID": uuidv4(),
        "Accept": "*/*"
      },
      data: requestData,
      timeout: 30000 // 30 秒超时
    };

    // 使用 Promise 包装 axios 调用
    return new Promise((resolve, reject) => {
      axios(axiosConfig)
        .then(function (response: any) {
          // 成功：转换 response.data 为 Buffer 并返回
          const bufferSize = response.data ? response.data.byteLength : 0;
          logger.info(`通义千问 TTS 响应成功，数据大小：${bufferSize} 字节`);
          resolve(Buffer.from(response.data));
        })
        .catch(function (error: any) {
          // 失败：记录错误并拒绝 Promise
          const errorMessage = error.response
            ? `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`
            : error.message || String(error);

          logger.error(`通义千问 TTS 请求失败：${errorMessage}`);
          reject(new Error(`通义千问 TTS 转换失败：${errorMessage}`));
        });
    });

  } catch (error) {
    // 捕获同步错误（如参数解析错误）
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error(`通义千问 TTS 参数错误：${errorMessage}`);
    throw new Error(`通义千问 TTS 转换失败：${errorMessage}`);
  }
};

/**
 * 获取通义千问可用语音列表
 *
 * @returns Promise<any[]> - 语音列表数组
 *
 * 说明：
 * - 首先尝试从 API 获取
 * - 如果失败，返回默认的语音列表
 * - 使用 try-catch 进行错误处理
 */
export const qwenVoicesApi = async (): Promise<any[]> => {
  try {
    // 尝试从 API 获取语音列表
    logger.info("尝试获取通义千问语音列表...");

    const axiosConfig = {
      method: "get",
      url: "https://nls-gateway-cn-shanghai.aliyuncs.com/voices",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      timeout: 5000 // 5 秒超时
    };

    return new Promise((resolve, reject) => {
      axios(axiosConfig)
        .then(function (response: any) {
          logger.info(`通义千问语音列表获取成功，共 ${response.data?.voices?.length || 0} 个语音`);
          resolve(response.data?.voices || []);
        })
        .catch(function (error: any) {
          // API 调用失败，使用默认列表
          const errorMessage = error.message || String(error);
          logger.warn(`通义千问语音列表获取失败：${errorMessage}，使用默认列表`);
          resolve(getDefaultQwenVoices());
        });
    });

  } catch (error) {
    // 捕获意外错误
    logger.warn("获取通义千问语音列表时发生意外，使用默认列表");
    return getDefaultQwenVoices();
  }
};

/**
 * 获取默认的通义千问语音列表
 *
 * 当 API 调用失败时使用的固定语音列表
 * 根据通义千问官方文档维护
 *
 * TypeScript 语法说明：
 * - const: 常量声明
 * - : any[]: 数组类型注解
 * - [] as const: 只读数组断言（如果需要）
 */
function getDefaultQwenVoices(): any[] {
  return [
    {
      voiceName: "zhichu-v1",
      voiceType: "zhichu",
      shortName: "zh-CN-zhichu-v1",
      locale: "zh-CN",
      language: "中文",
      gender: "Female",
      sampleRate: 16000,
      displayName: "知竹（女声）",
      description: "温柔知性的女声"
    },
    {
      voiceName: "zhiqi-v1",
      voiceType: "zhiqi",
      shortName: "zh-CN-zhiqi-v1",
      locale: "zh-CN",
      language: "中文",
      gender: "Male",
      sampleRate: 16000,
      displayName: "知棋（男声）",
      description: "沉稳温和的男声"
    },
    {
      voiceName: "zhichu-v2",
      voiceType: "zhichu",
      shortName: "zh-CN-zhichu-v2",
      locale: "zh-CN",
      language: "中文",
      gender: "Female",
      sampleRate: 24000,
      displayName: "知竹（女声，高清）",
      description: "温柔知性的女声，24kHz 高清"
    }
    // 可根据通义千问官方文档添加更多语音
  ];
}

// 导出模块对象，保持与其他 API 文件的一致性
export default {
  qwenTTSApi,
  qwenVoicesApi
};
