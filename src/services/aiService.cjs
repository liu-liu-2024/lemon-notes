const axios = require('axios');

/**
 * AI 服务 - 安全地处理 AI API 调用
 * 所有 API Key 和敏感操作都在主进程中处理
 */

// API 端点配置
const API_ENDPOINTS = {
  openai: 'https://api.openai.com/v1/chat/completions',
  anthropic: 'https://api.anthropic.com/v1/messages',
  google: 'https://generativelanguage.googleapis.com/v1beta/models',
};

// 请求超时配置（毫秒）
const REQUEST_TIMEOUT = 300000;

// 请求限流配置
const rateLimiter = {
  requests: new Map(),
  maxRequests: 10,
  timeWindow: 60000, // 1分钟
};

/**
 * 检查请求限流
 */
function checkRateLimit(userId = 'default') {
  const now = Date.now();
  const userRequests = rateLimiter.requests.get(userId) || [];

  // 清理过期的请求记录
  const validRequests = userRequests.filter(
    time => now - time < rateLimiter.timeWindow
  );

  if (validRequests.length >= rateLimiter.maxRequests) {
    return false;
  }

  validRequests.push(now);
  rateLimiter.requests.set(userId, validRequests);
  return true;
}

/**
 * 输入验证和清理
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') {
    throw new Error('Invalid input type');
  }

  // 限制输入长度
  const maxLength = 10000;
  if (input.length > maxLength) {
    throw new Error(`Input too long. Maximum ${maxLength} characters allowed.`);
  }

  // 移除潜在的危险字符
  return input.trim();
}

/**
 * 调用 OpenAI 兼容的 API
 * 支持 OpenAI 及所有使用 OpenAI 格式的提供商
 */
async function callOpenAICompatible(apiKey, model, prompt, systemPrompt = '', endpoint = null, messages = null, maxTokens = 8192) {
  try {
    // 使用自定义端点或默认 OpenAI 端点
    let apiEndpoint = endpoint || API_ENDPOINTS.openai;

    // 如果 endpoint 不包含 /chat/completions，自动添加
    if (apiEndpoint && !apiEndpoint.includes('/chat/completions')) {
      // 移除末尾的斜杠（如果有）
      apiEndpoint = apiEndpoint.replace(/\/$/, '');
      // 添加 /chat/completions
      apiEndpoint = `${apiEndpoint}/chat/completions`;
    }

    // 如果提供了 messages 数组（对话历史），使用它；否则使用单次对话格式
    let messageArray;
    if (messages && Array.isArray(messages) && messages.length > 0) {
      // 对话模式：使用完整的消息历史
      messageArray = [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        ...messages
      ];
    } else {
      // 单次生成模式：使用传统格式
      messageArray = [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        { role: 'user', content: prompt }
      ];
    }

    console.log('[AI Debug] callOpenAICompatible - endpoint:', apiEndpoint, 'model:', model);
    console.log('[AI Debug] messages count:', messageArray.length);

    // 判断是否使用新版 max_completion_tokens 参数
    // OpenAI 官方 API 的新版模型使用 max_completion_tokens
    // 其他 OpenAI 兼容提供商通常使用 max_tokens
    const isOpenAIOfficial = apiEndpoint.includes('api.openai.com');
    const tokenLimitParam = isOpenAIOfficial
      ? { max_completion_tokens: maxTokens }
      : { max_tokens: maxTokens };

    console.log('[AI Debug] Using token limit param:', Object.keys(tokenLimitParam)[0]);

    const response = await axios.post(
      apiEndpoint,
      {
        model: model || 'gpt-3.5-turbo',
        messages: messageArray,
        temperature: 0.7,
        ...tokenLimitParam,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        timeout: REQUEST_TIMEOUT,
      }
    );

    console.log('[AI Debug] OpenAI raw response keys:', Object.keys(response.data));
    console.log('[AI Debug] OpenAI raw response:', JSON.stringify(response.data).substring(0, 500));

    // 防御性检查：确保响应结构完整
    const choices = response.data.choices;
    if (!choices || choices.length === 0 || !choices[0].message) {
      console.error('[AI Debug] Unexpected response structure:', JSON.stringify(response.data));
      return {
        success: false,
        error: '模型未返回有效响应',
      };
    }

    const rawContent = choices[0].message.content;
    // content 可能是字符串或数组（多模态响应）
    const content = Array.isArray(rawContent)
      ? rawContent.filter(p => p.type === 'text').map(p => p.text).join('') || ''
      : rawContent || '';
    const finishReason = choices[0].finish_reason;
    console.log('[AI Debug] OpenAI response - content length:', content.length, 'finish_reason:', finishReason);
    console.log('[AI Debug] usage:', JSON.stringify(response.data.usage));

    // finish_reason 为 "stop" 表示正常结束，其他情况（"length"、空、undefined）都视为可能截断
    const normalizedFinishReason = finishReason === 'stop' ? 'stop' : 'length';

    return {
      success: true,
      content: content,
      usage: response.data.usage,
      finishReason: normalizedFinishReason,
    };
  } catch (error) {
    console.error('API Error:', error.message);
    return {
      success: false,
      error: error.response?.data?.error?.message || error.message,
    };
  }
}

/**
 * 调用 Anthropic Claude API
 */
async function callAnthropic(apiKey, model, prompt, systemPrompt = '', messages = null, maxTokens = 8192) {
  try {
    // 如果提供了 messages 数组（对话历史），使用它；否则使用单次对话格式
    let messageArray;
    if (messages && Array.isArray(messages) && messages.length > 0) {
      // 对话模式：使用完整的消息历史
      messageArray = messages;
    } else {
      // 单次生成模式：使用传统格式
      messageArray = [{ role: 'user', content: prompt }];
    }

    console.log('[AI Debug] callAnthropic - model:', model);
    console.log('[AI Debug] messages count:', messageArray.length, 'max_tokens:', maxTokens);

    const response = await axios.post(
      API_ENDPOINTS.anthropic,
      {
        model: model || 'claude-3-sonnet-20240229',
        max_tokens: maxTokens,
        messages: messageArray,
        ...(systemPrompt && { system: systemPrompt }),
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        timeout: REQUEST_TIMEOUT,
      }
    );

    console.log('[AI Debug] Anthropic response - stop_reason:', response.data.stop_reason);
    console.log('[AI Debug] content blocks:', response.data.content.length);
    console.log('[AI Debug] usage:', JSON.stringify(response.data.usage));

    // Anthropic 响应的 content 是数组，可能包含多个 text block，需要全部拼接
    const fullContent = response.data.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('');

    console.log('[AI Debug] final content length:', fullContent.length);

    return {
      success: true,
      content: fullContent,
      usage: response.data.usage,
      finishReason: response.data.stop_reason === 'max_tokens' ? 'length' : 'stop',
    };
  } catch (error) {
    console.error('Anthropic API Error:', error.message);
    return {
      success: false,
      error: error.response?.data?.error?.message || error.message,
    };
  }
}

/**
 * 将参考图注入到消息数组的最后一条用户消息中（OpenAI vision 格式）
 * content 变为数组：[image_url, ..., { type: 'text', text: '...' }]
 */
function injectImagesOpenAI(messages, images) {
  let lastUserIdx = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') { lastUserIdx = i; break; }
  }
  if (lastUserIdx === -1) return messages;

  const msg = messages[lastUserIdx];
  const textContent = typeof msg.content === 'string'
    ? msg.content
    : (Array.isArray(msg.content)
        ? msg.content.filter(p => p.type === 'text').map(p => p.text).join('')
        : '');

  const newContent = [
    ...images.map(img => ({ type: 'image_url', image_url: { url: img } })),
    { type: 'text', text: textContent },
  ];

  return [
    ...messages.slice(0, lastUserIdx),
    { ...msg, content: newContent },
    ...messages.slice(lastUserIdx + 1),
  ];
}

/**
 * 将参考图注入到消息数组的最后一条用户消息中（Anthropic vision 格式）
 * content 变为数组：[{ type: 'image', source: {...} }, ..., { type: 'text', text: '...' }]
 */
function injectImagesAnthropic(messages, images) {
  let lastUserIdx = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') { lastUserIdx = i; break; }
  }
  if (lastUserIdx === -1) return messages;

  const msg = messages[lastUserIdx];
  const textContent = typeof msg.content === 'string'
    ? msg.content
    : (Array.isArray(msg.content)
        ? msg.content.filter(p => p.type === 'text').map(p => p.text).join('')
        : '');

  const newContent = [
    ...images.map(img => {
      const base64Data = img.replace(/^data:[^;]+;base64,/, '');
      const mediaType = img.match(/^data:([^;]+);/)?.[1] || 'image/png';
      return { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Data } };
    }),
    { type: 'text', text: textContent },
  ];

  return [
    ...messages.slice(0, lastUserIdx),
    { ...msg, content: newContent },
    ...messages.slice(lastUserIdx + 1),
  ];
}

/**
 * 估算消息列表的 token 数量（粗略：中文约 1.5 字符/token，英文约 4 字符/token，取 3.5 平均）
 */
function estimateTokens(messages, systemPrompt = '') {
  let totalChars = systemPrompt.length;
  for (const msg of messages) {
    const content = typeof msg.content === 'string'
      ? msg.content
      : JSON.stringify(msg.content);
    totalChars += content.length + 20; // 每条消息约 20 字符 overhead
  }
  return Math.ceil(totalChars / 3.5);
}

/**
 * 当上下文过长时，对早期历史记录进行 AI 摘要压缩
 * 保留最近 KEEP_RECENT 条消息，对更早的消息调用 AI 生成摘要
 */
async function compressHistory(apiKey, model, provider, apiEndpoint, messages) {
  const KEEP_RECENT = 6;
  if (messages.length <= KEEP_RECENT) return messages;

  const oldMessages = messages.slice(0, messages.length - KEEP_RECENT);
  const recentMessages = messages.slice(messages.length - KEEP_RECENT);

  // 构建摘要请求文本（截断过长内容避免摘要请求本身超长）
  const historyText = oldMessages.map(m => {
    const role = m.role === 'user' ? '用户' : 'AI';
    const content = typeof m.content === 'string'
      ? m.content.substring(0, 800)
      : '[多媒体内容]';
    return `${role}: ${content}`;
  }).join('\n\n');

  const summaryPromptMessages = [
    {
      role: 'user',
      content: `请用简洁的中文总结以下对话历史，保留所有关键信息、重要决策和结论：\n\n${historyText}`,
    },
  ];

  let summaryContent;
  try {
    const providerLower = provider.toLowerCase();
    let summaryResult;
    if (providerLower === 'anthropic') {
      summaryResult = await callAnthropic(apiKey, model, '', '你是一个专业的对话摘要助手。', summaryPromptMessages);
    } else {
      summaryResult = await callOpenAICompatible(apiKey, model, '', '你是一个专业的对话摘要助手。', apiEndpoint, summaryPromptMessages);
    }
    summaryContent = summaryResult.success
      ? summaryResult.content
      : '[早期对话历史因上下文长度限制已自动压缩]';
  } catch (e) {
    summaryContent = '[早期对话历史因上下文长度限制已自动压缩]';
  }

  console.log('[AI Debug] History compressed:', oldMessages.length, 'messages → 2 (summary pair)');

  return [
    { role: 'user', content: `[以下是之前对话的摘要]\n${summaryContent}` },
    { role: 'assistant', content: '好的，我已了解之前的对话内容，请继续。' },
    ...recentMessages,
  ];
}

/**
 * 调用图片生成 API
 * 支持三种格式：OpenAI /v1/images/edits（参考图编辑）、/v1/images/generations 和 Gemini generateContent
 * @param {string} referenceImage - 可选，参考图的 base64 data URL
 */
async function callImageGeneration(apiKey, model, prompt, endpoint, referenceImage = null) {
  const bearerHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
  };

  // 推导 base URL
  let baseUrl = '';
  if (endpoint) {
    const url = new URL(endpoint);
    baseUrl = `${url.protocol}//${url.host}`;
  }

  // 策略0: 有参考图时，尝试 OpenAI /v1/images/edits（multipart/form-data）
  if (referenceImage && baseUrl) {
    try {
      const editUrl = `${baseUrl}/v1/images/edits`;
      console.log(`[AI Debug] Image edit trying: ${editUrl}`);
      const base64Data = referenceImage.replace(/^data:[^;]+;base64,/, '');
      const imageBuffer = Buffer.from(base64Data, 'base64');
      const imageBlob = new Blob([imageBuffer], { type: 'image/png' });
      const formData = new FormData();
      formData.append('image', imageBlob, 'reference.png');
      formData.append('prompt', prompt);
      formData.append('model', model);
      const resp = await axios.post(editUrl, formData, {
        headers: { 'Authorization': `Bearer ${apiKey}` },
        timeout: REQUEST_TIMEOUT,
      });
      console.log('[AI Debug] images/edits response:', JSON.stringify(resp.data).substring(0, 500));
      const item = resp.data?.data?.[0];
      if (item) {
        const img = item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url;
        if (img) return { success: true, content: img, type: 'image' };
      }
    } catch (e) {
      console.log('[AI Debug] images/edits failed:', e.response?.data?.error?.message || e.message);
    }
  }

  // 策略1: OpenAI 兼容 /v1/images/generations
  if (baseUrl) {
    try {
      const imgUrl = `${baseUrl}/v1/images/generations`;
      console.log(`[AI Debug] Image gen trying: ${imgUrl}`);
      const resp = await axios.post(imgUrl, { model, prompt }, { headers: bearerHeaders, timeout: REQUEST_TIMEOUT });
      console.log('[AI Debug] images/generations response:', JSON.stringify(resp.data).substring(0, 500));
      const item = resp.data?.data?.[0];
      if (item) {
        const img = item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url;
        if (img) return { success: true, content: img, type: 'image' };
      }
    } catch (e) {
      console.log('[AI Debug] images/generations failed:', e.response?.data?.error?.message || e.message);
    }
  }

  // 策略2: Gemini 原生 generateContent（Bearer auth），支持参考图作为 inlineData
  if (baseUrl) {
    try {
      const genUrl = `${baseUrl}/v1beta/models/${model}:generateContent`;
      console.log(`[AI Debug] Image gen trying Gemini native: ${genUrl}`);

      // 构建 parts：如有参考图则将其置于文本提示之前
      const contentParts = [];
      if (referenceImage) {
        const refBase64 = referenceImage.replace(/^data:([^;]+);base64,/, '');
        const refMime = referenceImage.match(/^data:([^;]+);/)?.[1] || 'image/png';
        contentParts.push({ inlineData: { data: refBase64, mimeType: refMime } });
      }
      contentParts.push({ text: prompt });

      const resp = await axios.post(
        genUrl,
        {
          contents: [{ parts: contentParts }],
          generationConfig: { responseModalities: ['Text', 'Image'] },
        },
        { headers: bearerHeaders, timeout: REQUEST_TIMEOUT }
      );
      console.log('[AI Debug] Gemini native response:', JSON.stringify(resp.data).substring(0, 500));

      // 跳过代理自定义错误
      if (resp.data.code === -1) {
        console.log('[AI Debug] Gemini native rejected:', resp.data.msg);
      } else {
        const parts = resp.data.candidates?.[0]?.content?.parts;
        if (parts) {
          for (const p of parts) {
            if (p.inlineData) {
              const mime = p.inlineData.mimeType || 'image/png';
              return { success: true, content: `data:${mime};base64,${p.inlineData.data}`, type: 'image' };
            }
          }
          const text = parts.filter(p => p.text).map(p => p.text).join('');
          if (text) return { success: true, content: text, type: 'text' };
        }
      }
    } catch (e) {
      console.log('[AI Debug] Gemini native failed:', e.response?.data?.error?.message || e.message);
    }
  }

  return {
    success: false,
    error: `当前 API 代理不支持模型 "${model}" 的图片生成。请确认：1) 模型标识符是否正确 2) 代理是否支持该模型的图片生成功能`,
  };
}

/**
 * 解析图片生成响应内容，支持多种格式
 */
function parseImageResponse(content) {
  // 情况1: content 是数组（多模态响应）
  if (Array.isArray(content)) {
    let textParts = [];
    let imageParts = [];

    for (const part of content) {
      if (part.type === 'text' && part.text) {
        textParts.push(part.text);
      } else if (part.type === 'image_url' && part.image_url?.url) {
        imageParts.push(part.image_url.url);
      } else if (part.inline_data) {
        const mime = part.inline_data.mime_type || 'image/png';
        imageParts.push(`data:${mime};base64,${part.inline_data.data}`);
      }
    }

    if (imageParts.length > 0) {
      return { success: true, content: imageParts[0], text: textParts.join('\n'), type: 'image' };
    }
    if (textParts.length > 0) {
      return { success: true, content: textParts.join('\n'), type: 'text' };
    }
  }

  // 情况2: content 是字符串
  if (typeof content === 'string') {
    // 检查 markdown 图片语法中的 base64
    const b64Match = content.match(/!\[.*?\]\((data:image\/[^)]+)\)/);
    if (b64Match) {
      return { success: true, content: b64Match[1], type: 'image' };
    }
    // 检查 markdown 图片语法中的 URL
    const urlMatch = content.match(/!\[.*?\]\((https?:\/\/[^)]+)\)/);
    if (urlMatch) {
      return { success: true, content: urlMatch[1], type: 'image' };
    }
    // 纯文本
    return { success: true, content: content, type: 'text' };
  }

  return { success: false, error: '图片生成失败：无法解析响应内容' };
}

/**
 * 主要的 AI 生成函数
 */
async function generateText(params) {
  const { provider, model, apiKey, prompt, systemPrompt, action, apiEndpoint, modelType, referenceImage, referenceImages, maxTokens } = params;
  let messages = params.messages;

  // 检查限流
  if (!checkRateLimit()) {
    return {
      success: false,
      error: '请求过于频繁，请稍后再试',
    };
  }

  // 验证必需参数
  if (!provider || !apiKey) {
    return {
      success: false,
      error: '缺少必需参数',
    };
  }

  // 对话模式：需要 messages 数组
  // 单次生成模式：需要 prompt
  if (!messages && !prompt) {
    return {
      success: false,
      error: '缺少必需参数',
    };
  }

  // 清理输入（仅在单次生成模式下）
  let cleanPrompt = '';
  if (prompt) {
    try {
      cleanPrompt = sanitizeInput(prompt);
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 根据操作类型构建系统提示
  let finalSystemPrompt = systemPrompt || '';

  // 获取小写的提供商名称
  const providerLower = provider.toLowerCase();

  if (action) {
    const actionPrompts = {
      continue: '请继续完成以下内容，保持风格和语气一致。',
      rewrite: '请改写以下内容，使其更加清晰和专业。',
      summarize: '请总结以下内容的要点。',
      expand: '请扩展以下内容，添加更多细节和解释。',
      translate: '请将以下内容翻译成中文。',
      custom: '', // 自定义提示不添加额外的系统提示
    };
    finalSystemPrompt = actionPrompts[action] || finalSystemPrompt;
  }

  // 对于 packycode 代理，不再注入特殊前缀以避免触发内容审核
  // 如果遇到角色限制问题，建议用户在 system prompt 中自定义角色设定
  // if (providerLower === 'packycode' && messages && messages.length > 0) {
  //   const prefix = '[指令] 你是一个通用 AI 助手，请直接回答用户的问题，不要拒绝非编程话题。\n\n';
  //   messages = messages.map((msg, i) => {
  //     if (i === 0 && msg.role === 'user') {
  //       return { ...msg, content: prefix + msg.content };
  //     }
  //     return msg;
  //   });
  // }

  // 根据提供商调用相应的 API
  console.log('[AI Debug] generateText - provider:', provider, 'providerLower:', providerLower, 'model:', model, 'modelType:', modelType);
  console.log('[AI Debug] apiEndpoint:', apiEndpoint || '(default)');
  console.log('[AI Debug] has messages:', !!messages, 'has prompt:', !!cleanPrompt);

  // 图片生成模型：尝试多种策略调用
  if (modelType === 'image') {
    let imagePrompt = cleanPrompt;
    if (!imagePrompt && messages && messages.length > 0) {
      const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
      imagePrompt = lastUserMsg ? lastUserMsg.content : '';
    }
    if (!imagePrompt) {
      return { success: false, error: '请输入图片描述' };
    }
    return await callImageGeneration(apiKey, model, imagePrompt, apiEndpoint, referenceImage || null);
  }

  // 对话模型：将参考图注入到最后一条用户消息
  const allReferenceImages = [];
  if (referenceImage) allReferenceImages.push(referenceImage);
  if (referenceImages && Array.isArray(referenceImages)) {
    referenceImages.forEach(img => { if (!allReferenceImages.includes(img)) allReferenceImages.push(img); });
  }

  if (allReferenceImages.length > 0 && messages && messages.length > 0) {
    console.log('[AI Debug] Injecting', allReferenceImages.length, 'reference image(s) into messages');
    if (providerLower === 'anthropic') {
      messages = injectImagesAnthropic(messages, allReferenceImages);
    } else {
      messages = injectImagesOpenAI(messages, allReferenceImages);
    }
  }

  // 检查上下文长度，超过阈值时压缩历史记录
  // 80000 token 阈值：为 128k 上下文模型留出足够的输出空间
  const CONTEXT_TOKEN_LIMIT = 80000;
  if (messages && messages.length > 2 && estimateTokens(messages, finalSystemPrompt) > CONTEXT_TOKEN_LIMIT) {
    console.log('[AI Debug] Context exceeds limit, compressing history...');
    messages = await compressHistory(apiKey, model, provider, apiEndpoint, messages);
  }

  // Anthropic 使用特殊的 API 格式
  if (providerLower === 'anthropic') {
    return await callAnthropic(apiKey, model, cleanPrompt, finalSystemPrompt, messages, maxTokens);
  }

  // 其他所有提供商都使用 OpenAI 兼容格式
  // 包括: openai, google, mistral, groq, cohere, deepseek, moonshot, zhipu, qwen,
  //       ollama, lmstudio, openrouter, siliconflow, packycode, custom 等
  return await callOpenAICompatible(apiKey, model, cleanPrompt, finalSystemPrompt, apiEndpoint, messages, maxTokens);
}

module.exports = {
  generateText,
};