// AI 提供商配置
export const AI_PROVIDERS = {
  openai: {
    name: 'OpenAI',
    icon: '🤖',
    color: '#10a37f',
    endpoint: 'https://api.openai.com/v1',
    models: [
      {
        id: 'gpt-4-turbo-preview',
        name: 'GPT-4 Turbo',
        type: 'text',
        recommended: true,
      },
      { id: 'gpt-4', name: 'GPT-4', type: 'text' },
      { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', type: 'text' },
      { id: 'dall-e-3', name: 'DALL-E 3', type: 'image' },
      { id: 'dall-e-2', name: 'DALL-E 2', type: 'image' },
    ],
  },
  anthropic: {
    name: 'Anthropic',
    icon: '🧠',
    color: '#d97757',
    endpoint: 'https://api.anthropic.com/v1',
    models: [
      {
        id: 'claude-3-opus-20240229',
        name: 'Claude 3 Opus',
        type: 'text',
        recommended: true,
      },
      { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet', type: 'text' },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', type: 'text' },
      { id: 'claude-2.1', name: 'Claude 2.1', type: 'text' },
    ],
  },
  google: {
    name: 'Google',
    icon: '🔍',
    color: '#4285f4',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta',
    models: [
      { id: 'gemini-pro', name: 'Gemini Pro', type: 'text', recommended: true },
      { id: 'gemini-pro-vision', name: 'Gemini Pro Vision', type: 'text' },
      { id: 'gemini-ultra', name: 'Gemini Ultra', type: 'text' },
    ],
  },
  azure: {
    name: 'Azure OpenAI',
    icon: '☁️',
    color: '#0078d4',
    endpoint: 'https://{resource}.openai.azure.com',
    models: [
      { id: 'gpt-4', name: 'GPT-4', type: 'text' },
      { id: 'gpt-35-turbo', name: 'GPT-3.5 Turbo', type: 'text' },
    ],
  },
  mistral: {
    name: 'Mistral AI',
    icon: '🌪️',
    color: '#ff7000',
    endpoint: 'https://api.mistral.ai/v1',
    models: [
      {
        id: 'mistral-large-latest',
        name: 'Mistral Large',
        type: 'text',
        recommended: true,
      },
      { id: 'mistral-medium-latest', name: 'Mistral Medium', type: 'text' },
      { id: 'mistral-small-latest', name: 'Mistral Small', type: 'text' },
    ],
  },
  groq: {
    name: 'Groq',
    icon: '⚡',
    color: '#f55036',
    endpoint: 'https://api.groq.com/openai/v1',
    models: [
      {
        id: 'mixtral-8x7b-32768',
        name: 'Mixtral 8x7B',
        type: 'text',
        recommended: true,
      },
      { id: 'llama2-70b-4096', name: 'LLaMA2 70B', type: 'text' },
    ],
  },
  cohere: {
    name: 'Cohere',
    icon: '🎯',
    color: '#39594d',
    endpoint: 'https://api.cohere.ai/v1',
    models: [
      { id: 'command', name: 'Command', type: 'text', recommended: true },
      { id: 'command-light', name: 'Command Light', type: 'text' },
    ],
  },
  deepseek: {
    name: 'DeepSeek',
    icon: '🔬',
    color: '#1a73e8',
    endpoint: 'https://api.deepseek.com/v1',
    models: [
      {
        id: 'deepseek-chat',
        name: 'DeepSeek Chat',
        type: 'text',
        recommended: true,
      },
      { id: 'deepseek-coder', name: 'DeepSeek Coder', type: 'text' },
    ],
  },
  moonshot: {
    name: '月之暗面 (Kimi)',
    icon: '🌙',
    color: '#6366f1',
    endpoint: 'https://api.moonshot.cn/v1',
    models: [
      {
        id: 'moonshot-v1-8k',
        name: 'Moonshot v1 8K',
        type: 'text',
        recommended: true,
      },
      { id: 'moonshot-v1-32k', name: 'Moonshot v1 32K', type: 'text' },
      { id: 'moonshot-v1-128k', name: 'Moonshot v1 128K', type: 'text' },
    ],
  },
  zhipu: {
    name: '智谱 AI (ChatGLM)',
    icon: '🎓',
    color: '#0066ff',
    endpoint: 'https://open.bigmodel.cn/api/paas/v4',
    models: [
      { id: 'glm-4', name: 'GLM-4', type: 'text', recommended: true },
      { id: 'glm-3-turbo', name: 'GLM-3 Turbo', type: 'text' },
    ],
  },
  qwen: {
    name: '阿里云 (通义千问)',
    icon: '☁️',
    color: '#ff6a00',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: [
      {
        id: 'qwen-turbo',
        name: '通义千问 Turbo',
        type: 'text',
        recommended: true,
      },
      { id: 'qwen-plus', name: '通义千问 Plus', type: 'text' },
      { id: 'qwen-max', name: '通义千问 Max', type: 'text' },
    ],
  },
  baidu: {
    name: '百度 (文心一言)',
    icon: '🐻',
    color: '#2932e1',
    endpoint: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1',
    models: [
      {
        id: 'ernie-bot-4',
        name: '文心一言 4.0',
        type: 'text',
        recommended: true,
      },
      { id: 'ernie-bot', name: '文心一言 3.5', type: 'text' },
      { id: 'ernie-bot-turbo', name: '文心一言 Turbo', type: 'text' },
    ],
  },
  ollama: {
    name: 'Ollama (本地)',
    icon: '🦙',
    color: '#000000',
    endpoint: 'http://localhost:11434/api',
    models: [
      { id: 'llama2', name: 'LLaMA 2', type: 'text' },
      { id: 'mistral', name: 'Mistral', type: 'text' },
      { id: 'codellama', name: 'Code LLaMA', type: 'text' },
    ],
  },
  lmstudio: {
    name: 'LM Studio (本地)',
    icon: '💻',
    color: '#5b21b6',
    endpoint: 'http://localhost:1234/v1',
    models: [{ id: 'local-model', name: '本地模型', type: 'text' }],
  },
  openrouter: {
    name: 'OpenRouter',
    icon: '🔀',
    color: '#8b5cf6',
    endpoint: 'https://openrouter.ai/api/v1',
    models: [
      {
        id: 'openai/gpt-4-turbo-preview',
        name: 'GPT-4 Turbo',
        type: 'text',
        recommended: true,
      },
      {
        id: 'anthropic/claude-3-opus',
        name: 'Claude 3 Opus',
        type: 'text',
        recommended: true,
      },
      { id: 'google/gemini-pro', name: 'Gemini Pro', type: 'text' },
      { id: 'meta-llama/llama-2-70b-chat', name: 'LLaMA 2 70B', type: 'text' },
      {
        id: 'mistralai/mixtral-8x7b-instruct',
        name: 'Mixtral 8x7B',
        type: 'text',
      },
      {
        id: 'anthropic/claude-3-sonnet',
        name: 'Claude 3 Sonnet',
        type: 'text',
      },
      { id: 'openai/gpt-3.5-turbo', name: 'GPT-3.5 Turbo', type: 'text' },
    ],
  },
  siliconflow: {
    name: '胜算云 (SiliconFlow)',
    icon: '🚀',
    color: '#06b6d4',
    endpoint: 'https://api.siliconflow.cn/v1',
    models: [
      {
        id: 'Qwen/Qwen2-7B-Instruct',
        name: 'Qwen2 7B',
        type: 'text',
        recommended: true,
      },
      {
        id: 'Qwen/Qwen2-72B-Instruct',
        name: 'Qwen2 72B',
        type: 'text',
        recommended: true,
      },
      { id: 'deepseek-ai/DeepSeek-V2-Chat', name: 'DeepSeek V2', type: 'text' },
      { id: 'THUDM/glm-4-9b-chat', name: 'GLM-4 9B', type: 'text' },
      {
        id: 'meta-llama/Meta-Llama-3-8B-Instruct',
        name: 'LLaMA 3 8B',
        type: 'text',
      },
      {
        id: 'meta-llama/Meta-Llama-3-70B-Instruct',
        name: 'LLaMA 3 70B',
        type: 'text',
      },
      {
        id: 'stabilityai/stable-diffusion-3-medium',
        name: 'Stable Diffusion 3',
        type: 'image',
      },
      {
        id: 'black-forest-labs/FLUX.1-schnell',
        name: 'FLUX.1 Schnell',
        type: 'image',
      },
    ],
  },
  packycode: {
    name: 'Packycode',
    icon: '📦',
    color: '#f59e0b',
    endpoint: 'https://www.packyapi.com/v1/chat/completions',
    models: [
      {
        id: 'gpt-4-turbo',
        name: 'GPT-4 Turbo',
        type: 'text',
        recommended: true,
      },
      { id: 'gpt-4', name: 'GPT-4', type: 'text' },
      { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', type: 'text' },
      {
        id: 'claude-3-opus',
        name: 'Claude 3 Opus',
        type: 'text',
        recommended: true,
      },
      { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', type: 'text' },
      {
        id: 'claude-haiku-4-5-20251001',
        name: 'Claude Haiku 4.5',
        type: 'text',
        recommended: true,
      },
      { id: 'gemini-pro', name: 'Gemini Pro', type: 'text' },
    ],
  },
  custom: {
    name: '自定义',
    icon: '⚙️',
    color: '#6b7280',
    endpoint: '',
    models: [],
  },
};

// 获取提供商列表
export const getProviderList = () => {
  return Object.keys(AI_PROVIDERS).map((key) => ({
    value: key,
    label: AI_PROVIDERS[key].name,
    icon: AI_PROVIDERS[key].icon,
    color: AI_PROVIDERS[key].color,
  }));
};

// 获取提供商的模型列表
export const getProviderModels = (provider) => {
  return AI_PROVIDERS[provider]?.models || [];
};

// 获取提供商的默认端点
export const getProviderEndpoint = (provider) => {
  return AI_PROVIDERS[provider]?.endpoint || '';
};
