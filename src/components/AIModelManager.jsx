import React, { useState, useEffect } from 'react';
import { aiModelService, apiKeyService } from '../services/dataService';
import {
  AI_PROVIDERS,
  getProviderList,
  getProviderModels,
  getProviderEndpoint,
} from '../utils/aiProviders';
import './AIModelManager.css';

function AIModelManager({ isOpen, onClose }) {
  const [models, setModels] = useState([]);
  const [apiKeys, setApiKeys] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingModel, setEditingModel] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState('openai');
  const [providerModels, setProviderModels] = useState([]);
  const [activeTab, setActiveTab] = useState('models'); // 'models' or 'apikeys'
  const [showApiKeyForm, setShowApiKeyForm] = useState(false);
  const [apiKeyFormData, setApiKeyFormData] = useState({
    provider: '',
    apiKey: '',
  });
  const [formData, setFormData] = useState({
    name: '',
    provider: 'openai',
    model_identifier: '',
    model_type: 'text',
    api_endpoint: '',
    api_key: '',
    max_tokens: 8192,
    parameters: '{}',
  });

  const loadModels = async () => {
    const allModels = await aiModelService.getAll();
    setModels(allModels);
  };

  const loadApiKeys = async () => {
    const keys = await apiKeyService.getAll();
    const keyMap = {};
    keys.forEach((k) => {
      keyMap[k.provider] = k.api_key;
    });
    setApiKeys(keyMap);
  };

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadModels();

      loadApiKeys();
    }
  }, [isOpen]);

  useEffect(() => {
    // 当选择提供商时，加载该提供商的模型列表
    const models = getProviderModels(selectedProvider);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProviderModels(models);

    // 自动填充端点
    if (!editingModel) {
      const endpoint = getProviderEndpoint(selectedProvider);
      setFormData((prev) => ({ ...prev, api_endpoint: endpoint }));
    }
  }, [selectedProvider, editingModel]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 保存 API Key（如果提供了新的）
    if (formData.api_key && formData.api_key.trim()) {
      await apiKeyService.set(formData.provider, formData.api_key.trim());
      await loadApiKeys();
    }

    // 保存模型（不包含 api_key 字段）
    const { api_key, ...modelData } = formData;
    if (editingModel) {
      await aiModelService.update(editingModel.id, modelData);
    } else {
      await aiModelService.create(modelData);
    }

    setShowAddForm(false);
    setEditingModel(null);
    resetForm();
    loadModels();
  };

  const handleEdit = (model) => {
    setEditingModel(model);
    setSelectedProvider(model.provider);
    setFormData({
      name: model.name,
      provider: model.provider,
      model_identifier: model.model_identifier,
      model_type: model.model_type,
      api_endpoint: model.api_endpoint || '',
      api_key: '', // 编辑时不显示现有的 API Key
      max_tokens: model.max_tokens || 8192,
      parameters: model.parameters || '{}',
    });
    setShowAddForm(true);
  };

  const handleProviderChange = (provider) => {
    setSelectedProvider(provider);
    setFormData((prev) => ({
      ...prev,
      provider: provider,
      api_endpoint: getProviderEndpoint(provider),
      api_key: '', // 切换提供商时清空 API Key 输入
    }));
  };

  const handleQuickAdd = (providerModel) => {
    setFormData((prev) => ({
      ...prev,
      name: providerModel.name,
      provider: selectedProvider,
      model_identifier: providerModel.id,
      model_type: providerModel.type,
      api_endpoint: getProviderEndpoint(selectedProvider),
      parameters: '{}',
    }));
  };

  const handleDelete = async (id) => {
    if (window.confirm('确定删除此模型吗？')) {
      await aiModelService.delete(id);
      loadModels();
    }
  };

  const handleToggleEnabled = async (model) => {
    await aiModelService.update(model.id, { is_enabled: !model.is_enabled });
    loadModels();
  };

  const handleSetDefault = async (id) => {
    await aiModelService.setDefault(id);
    loadModels();
  };

  const handleSaveApiKey = async (provider, key) => {
    if (key && key.trim()) {
      await apiKeyService.set(provider, key.trim());
      loadApiKeys();
      setShowApiKeyForm(false);
      setApiKeyFormData({ provider: '', apiKey: '' });
    }
  };

  const handleDeleteApiKey = async (provider) => {
    if (
      window.confirm(
        `确定删除 ${AI_PROVIDERS[provider]?.name || provider} 的 API Key 吗？`
      )
    ) {
      await apiKeyService.delete(provider);
      loadApiKeys();
    }
  };

  const handleOpenApiKeyForm = (provider = '') => {
    setApiKeyFormData({ provider, apiKey: '' });
    setShowApiKeyForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      provider: 'openai',
      model_identifier: '',
      model_type: 'text',
      api_endpoint: getProviderEndpoint('openai'),
      api_key: '',
      max_tokens: 8192,
      parameters: '{}',
    });
    setSelectedProvider('openai');
  };

  if (!isOpen) return null;

  const groupedModels = models.reduce((acc, model) => {
    if (!acc[model.provider]) {
      acc[model.provider] = [];
    }
    acc[model.provider].push(model);
    return acc;
  }, {});

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content ai-model-manager"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>AI 模型管理</h2>
          <button className="btn-close" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* 标签页切换 */}
        <div className="tabs">
          <button
            className={`tab ${activeTab === 'models' ? 'active' : ''}`}
            onClick={() => setActiveTab('models')}
          >
            模型配置
          </button>
          <button
            className={`tab ${activeTab === 'apikeys' ? 'active' : ''}`}
            onClick={() => setActiveTab('apikeys')}
          >
            API Keys
          </button>
        </div>

        <div className="modal-body">
          {/* 模型配置标签页 */}
          {activeTab === 'models' && (
            <>
              <div className="manager-actions">
                <button
                  className="btn-primary"
                  onClick={() => {
                    setShowAddForm(true);
                    setEditingModel(null);
                    resetForm();
                  }}
                >
                  + 添加模型
                </button>
              </div>

              {showAddForm && (
                <div className="model-form">
                  <h3>{editingModel ? '编辑模型' : '添加新模型'}</h3>

                  {/* 提供商选择 */}
                  <div className="provider-selector">
                    <label>选择提供商</label>
                    <div className="provider-grid">
                      {getProviderList().map((provider) => (
                        <button
                          key={provider.value}
                          type="button"
                          className={`provider-card ${selectedProvider === provider.value ? 'selected' : ''}`}
                          onClick={() => handleProviderChange(provider.value)}
                        >
                          <span
                            className="provider-icon"
                            style={{ color: provider.color }}
                          >
                            {provider.icon}
                          </span>
                          <span className="provider-name">
                            {provider.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 快速选择预设模型 */}
                  {providerModels.length > 0 && (
                    <div className="quick-select">
                      <label>快速选择（可选）</label>
                      <div className="model-presets">
                        {providerModels.map((model) => (
                          <button
                            key={model.id}
                            type="button"
                            className={`preset-btn ${formData.model_identifier === model.id ? 'selected' : ''}`}
                            onClick={() => handleQuickAdd(model)}
                          >
                            {model.name}
                            {model.recommended && (
                              <span className="badge-recommended">推荐</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="form-row">
                      <label>
                        模型名称
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) =>
                            setFormData({ ...formData, name: e.target.value })
                          }
                          placeholder="例如: GPT-4 Turbo"
                          required
                        />
                      </label>
                      <label>
                        类型
                        <select
                          value={formData.model_type}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              model_type: e.target.value,
                            })
                          }
                        >
                          <option value="text">文本生成</option>
                          <option value="image">图片生成</option>
                        </select>
                      </label>
                    </div>

                    <div className="form-row">
                      <label>
                        模型标识符
                        <input
                          type="text"
                          value={formData.model_identifier}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              model_identifier: e.target.value,
                            })
                          }
                          placeholder="例如: gpt-4-turbo-preview"
                          required
                        />
                        <span className="field-hint">模型的 API 标识符</span>
                      </label>
                      <label>
                        最大输出 Tokens
                        <input
                          type="number"
                          value={formData.max_tokens}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              max_tokens: parseInt(e.target.value, 10) || 8192,
                            })
                          }
                          min="1"
                          max="2000000"
                          placeholder="8192"
                        />
                        <span className="field-hint">模型单次输出的 token 上限</span>
                      </label>
                    </div>

                    <label>
                      API 端点
                      <input
                        type="text"
                        value={formData.api_endpoint}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            api_endpoint: e.target.value,
                          })
                        }
                        placeholder="留空使用默认端点"
                      />
                      <span className="field-hint">
                        {AI_PROVIDERS[selectedProvider]?.endpoint ||
                          '自定义 API 端点'}
                      </span>
                    </label>

                    <label>
                      API Key
                      <div className="apikey-input-wrapper">
                        {apiKeys[selectedProvider] && (
                          <div className="apikey-status-inline">
                            <span className="status-badge configured">
                              ✓ 已配置
                            </span>
                            <code className="apikey-preview">
                              {apiKeys[selectedProvider].substring(0, 8)}...
                              {apiKeys[selectedProvider].substring(
                                apiKeys[selectedProvider].length - 4
                              )}
                            </code>
                          </div>
                        )}
                        <input
                          type="password"
                          value={formData.api_key}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              api_key: e.target.value,
                            })
                          }
                          placeholder={
                            apiKeys[selectedProvider]
                              ? '留空保持不变，或输入新的 API Key'
                              : '输入 API Key'
                          }
                          required={!apiKeys[selectedProvider]}
                        />
                      </div>
                      <span className="field-hint">
                        {apiKeys[selectedProvider]
                          ? '已配置 API Key，留空则保持不变'
                          : '此提供商尚未配置 API Key，请输入'}
                      </span>
                    </label>

                    <div className="form-actions">
                      <button type="submit" className="btn-primary">
                        {editingModel ? '更新模型' : '添加模型'}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setShowAddForm(false);
                          setEditingModel(null);
                          resetForm();
                        }}
                      >
                        取消
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="models-list">
                {Object.keys(groupedModels).map((provider) => {
                  const providerInfo = AI_PROVIDERS[provider] || {
                    name: provider,
                    icon: '📊',
                    color: '#6b7280',
                  };
                  return (
                    <div key={provider} className="provider-group">
                      <div className="provider-header">
                        <h3 style={{ color: providerInfo.color }}>
                          {providerInfo.icon} {providerInfo.name}
                        </h3>
                      </div>

                      <div className="model-cards">
                        {groupedModels[provider].map((model) => (
                          <div
                            key={model.id}
                            className={`model-card ${!model.is_enabled ? 'disabled' : ''}`}
                          >
                            <div className="model-card-header">
                              <div className="model-status">
                                <span
                                  className={`status-indicator ${model.is_enabled ? 'online' : 'offline'}`}
                                ></span>
                                <div>
                                  <h4>{model.name}</h4>
                                  {model.is_default && (
                                    <span className="badge-default">
                                      ⭐ 默认
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="model-actions">
                                <button
                                  onClick={() => handleEdit(model)}
                                  title="编辑"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => handleDelete(model.id)}
                                  title="删除"
                                >
                                  🗑️
                                </button>
                              </div>
                            </div>

                            <div className="model-info">
                              <span className="model-type">
                                {model.model_type === 'text'
                                  ? '文本生成'
                                  : '图片生成'}
                              </span>
                              <span className="model-id">
                                {model.model_identifier}
                              </span>
                              {model.model_type === 'text' && (
                                <span className="model-max-tokens" title="最大输出 Tokens">
                                  最大 {(model.max_tokens || 8192).toLocaleString()} tokens
                                </span>
                              )}
                            </div>

                            <div className="model-card-actions">
                              <button
                                className={`btn-toggle ${model.is_enabled ? 'enabled' : 'disabled'}`}
                                onClick={() => handleToggleEnabled(model)}
                              >
                                {model.is_enabled ? '已启用' : '已禁用'}
                              </button>
                              {!model.is_default && model.is_enabled && (
                                <button
                                  className="btn-set-default"
                                  onClick={() => handleSetDefault(model.id)}
                                >
                                  设为默认
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

                {models.length === 0 && !showAddForm && (
                  <div className="empty-state">
                    <p>还没有添加任何模型</p>
                    <p className="hint">点击"添加模型"按钮开始配置</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* API Keys 标签页 */}
          {activeTab === 'apikeys' && (
            <>
              <div className="manager-actions">
                <button
                  className="btn-primary"
                  onClick={() => handleOpenApiKeyForm()}
                >
                  + 添加 API Key
                </button>
              </div>

              {showApiKeyForm && (
                <div className="model-form">
                  <h3>添加/更新 API Key</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveApiKey(
                        apiKeyFormData.provider,
                        apiKeyFormData.apiKey
                      );
                    }}
                  >
                    <label>
                      选择提供商
                      <select
                        value={apiKeyFormData.provider}
                        onChange={(e) =>
                          setApiKeyFormData({
                            ...apiKeyFormData,
                            provider: e.target.value,
                          })
                        }
                        required
                      >
                        <option value="">请选择...</option>
                        {getProviderList().map((provider) => (
                          <option key={provider.value} value={provider.value}>
                            {provider.icon} {provider.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      API Key
                      <input
                        type="password"
                        value={apiKeyFormData.apiKey}
                        onChange={(e) =>
                          setApiKeyFormData({
                            ...apiKeyFormData,
                            apiKey: e.target.value,
                          })
                        }
                        placeholder="输入 API Key"
                        required
                      />
                      <span className="field-hint">
                        API Key 将被加密存储在本地
                      </span>
                    </label>

                    <div className="form-actions">
                      <button type="submit" className="btn-primary">
                        保存
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setShowApiKeyForm(false);
                          setApiKeyFormData({ provider: '', apiKey: '' });
                        }}
                      >
                        取消
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="apikeys-list">
                {getProviderList().map((provider) => {
                  const hasKey = !!apiKeys[provider.value];
                  const providerInfo = AI_PROVIDERS[provider.value];

                  return (
                    <div key={provider.value} className="apikey-card">
                      <div className="apikey-header">
                        <div className="apikey-info">
                          <span
                            className="provider-icon"
                            style={{ color: provider.color }}
                          >
                            {provider.icon}
                          </span>
                          <div>
                            <h4>{provider.label}</h4>
                            <span className="apikey-endpoint">
                              {providerInfo?.endpoint || '自定义端点'}
                            </span>
                          </div>
                        </div>
                        <div className="apikey-status">
                          {hasKey ? (
                            <span className="status-badge configured">
                              ✓ 已配置
                            </span>
                          ) : (
                            <span className="status-badge not-configured">
                              未配置
                            </span>
                          )}
                        </div>
                      </div>

                      {hasKey && (
                        <div className="apikey-value">
                          <code>
                            {apiKeys[provider.value].substring(0, 8)}...
                            {apiKeys[provider.value].substring(
                              apiKeys[provider.value].length - 4
                            )}
                          </code>
                        </div>
                      )}

                      <div className="apikey-actions">
                        <button
                          className="btn-small"
                          onClick={() => handleOpenApiKeyForm(provider.value)}
                        >
                          {hasKey ? '🔑 更新' : '➕ 添加'}
                        </button>
                        {hasKey && (
                          <button
                            className="btn-small btn-danger"
                            onClick={() => handleDeleteApiKey(provider.value)}
                          >
                            🗑️ 删除
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIModelManager;
