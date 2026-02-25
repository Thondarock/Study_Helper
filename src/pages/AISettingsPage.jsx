import { useState, useEffect } from 'react';
import {
    PROVIDERS, getAIConfig, setProviderKey, setActiveProvider,
    removeProviderKey, testConnection, fetchModels, pickCheapestModel
} from '../services/aiService';
import {
    Sparkles, MessageSquare, Brain, Zap, Check, X,
    Eye, EyeOff, Loader2, Trash2, ChevronDown, Shield, RefreshCw,
    CircleDollarSign
} from 'lucide-react';

const providerIcons = {
    gemini: Sparkles,
    openai: MessageSquare,
    claude: Brain,
    grok: Zap,
};

export default function AISettingsPage() {
    const [config, setConfig] = useState(getAIConfig());
    const [showKeys, setShowKeys] = useState({});
    const [testing, setTesting] = useState({});
    const [testResults, setTestResults] = useState({});
    const [editKeys, setEditKeys] = useState({});
    const [editModels, setEditModels] = useState({});
    const [availableModels, setAvailableModels] = useState({});
    const [fetchingModels, setFetchingModels] = useState({});
    const [modelErrors, setModelErrors] = useState({});

    useEffect(() => {
        const cfg = getAIConfig();
        setConfig(cfg);
        const keys = {};
        const models = {};
        for (const [id, pConfig] of Object.entries(cfg.providers)) {
            keys[id] = pConfig.apiKey || '';
            models[id] = pConfig.model || '';
        }
        setEditKeys(keys);
        setEditModels(models);
    }, []);

    const handleFetchModels = async (providerId) => {
        const key = editKeys[providerId]?.trim();
        if (!key) return;

        setFetchingModels(prev => ({ ...prev, [providerId]: true }));
        setModelErrors(prev => ({ ...prev, [providerId]: null }));

        try {
            const models = await fetchModels(providerId, key);
            setAvailableModels(prev => ({ ...prev, [providerId]: models }));

            // Auto-select cheapest model
            const cheapest = pickCheapestModel(models);
            if (cheapest) {
                setEditModels(prev => ({ ...prev, [providerId]: cheapest }));
            }
        } catch (err) {
            setModelErrors(prev => ({ ...prev, [providerId]: err.message }));
        } finally {
            setFetchingModels(prev => ({ ...prev, [providerId]: false }));
        }
    };

    const handleSave = (providerId) => {
        const key = editKeys[providerId]?.trim();
        if (!key) return;
        const model = editModels[providerId] || '';
        setProviderKey(providerId, key, model);
        const newConfig = getAIConfig();
        setConfig(newConfig);
    };

    const handleSetActive = (providerId) => {
        setActiveProvider(providerId);
        setConfig(getAIConfig());
    };

    const handleRemove = (providerId) => {
        removeProviderKey(providerId);
        setConfig(getAIConfig());
        setEditKeys(prev => ({ ...prev, [providerId]: '' }));
        setEditModels(prev => ({ ...prev, [providerId]: '' }));
        setAvailableModels(prev => ({ ...prev, [providerId]: undefined }));
        setTestResults(prev => ({ ...prev, [providerId]: null }));
    };

    const handleTest = async (providerId) => {
        const key = editKeys[providerId]?.trim();
        const model = editModels[providerId];
        if (!key || !model) return;
        setTesting(prev => ({ ...prev, [providerId]: true }));
        setTestResults(prev => ({ ...prev, [providerId]: null }));

        const result = await testConnection(providerId, key, model);
        setTestResults(prev => ({ ...prev, [providerId]: result }));
        setTesting(prev => ({ ...prev, [providerId]: false }));
    };

    const toggleShowKey = (id) => setShowKeys(prev => ({ ...prev, [id]: !prev[id] }));

    const models = (id) => availableModels[id] || [];

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-10">
                <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 mb-2">AI Engine Setup</h1>
                <p className="text-slate-500 text-lg font-medium max-w-2xl">
                    Enter your API key → we'll fetch available models → auto-select the cheapest one. Your keys stay in your browser only.
                </p>
            </div>

            {/* Security Notice */}
            <div className="mb-8 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3">
                <Shield size={20} className="text-emerald-600 mt-0.5 shrink-0" />
                <div>
                    <p className="text-sm font-bold text-emerald-800">Your keys are safe</p>
                    <p className="text-sm text-emerald-600">
                        API keys are stored only in your browser's localStorage. They are never uploaded to any server or shared with other users.
                    </p>
                </div>
            </div>

            {/* Provider Cards */}
            <div className="flex flex-col gap-6">
                {Object.entries(PROVIDERS).map(([id, provider]) => {
                    const Icon = providerIcons[id];
                    const isConfigured = !!config.providers[id]?.apiKey;
                    const isActive = config.activeProvider === id;
                    const testResult = testResults[id];
                    const providerModels = models(id);
                    const isFetching = fetchingModels[id];
                    const modelError = modelErrors[id];

                    return (
                        <div
                            key={id}
                            className={`antigravity-card bg-white rounded-2xl p-6 md:p-8 border-2 transition-all duration-300 ${isActive ? 'border-[#13c8ec] shadow-[var(--shadow-float)]' : 'border-slate-100'
                                }`}
                        >
                            {/* Card Header */}
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-4">
                                    <div
                                        className="size-12 rounded-2xl flex items-center justify-center text-white shadow-lg"
                                        style={{ backgroundColor: provider.color }}
                                    >
                                        <Icon size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-900">{provider.name}</h3>
                                        <p className="text-sm text-slate-500">
                                            {isConfigured
                                                ? (isActive
                                                    ? `✅ Active — ${config.providers[id]?.model || 'no model selected'}`
                                                    : `Configured — ${config.providers[id]?.model || 'no model selected'}`)
                                                : 'Not configured'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {isConfigured && !isActive && (
                                        <button
                                            onClick={() => handleSetActive(id)}
                                            className="px-4 py-2 rounded-full bg-[#13c8ec] text-white text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all"
                                        >
                                            Set Active
                                        </button>
                                    )}
                                    {isActive && (
                                        <span className="px-4 py-2 rounded-full bg-[#13c8ec]/10 text-[#13c8ec] text-sm font-bold flex items-center gap-1">
                                            <Check size={14} /> Active
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Step 1: API Key Input */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">
                                        Step 1 — Enter API Key
                                    </label>
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <input
                                                type={showKeys[id] ? 'text' : 'password'}
                                                value={editKeys[id] || ''}
                                                onChange={(e) => setEditKeys(prev => ({ ...prev, [id]: e.target.value }))}
                                                placeholder={`Enter your ${provider.name} API key`}
                                                className="w-full px-4 py-3 pr-10 rounded-xl border border-slate-200 focus:border-[#13c8ec] focus:ring-2 focus:ring-[#13c8ec]/20 outline-none text-sm font-medium transition-all"
                                            />
                                            <button
                                                onClick={() => toggleShowKey(id)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                            >
                                                {showKeys[id] ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                        <button
                                            onClick={() => handleFetchModels(id)}
                                            disabled={!editKeys[id]?.trim() || isFetching}
                                            className="px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
                                        >
                                            {isFetching ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                                            Fetch Models
                                        </button>
                                    </div>
                                </div>

                                {/* Model error */}
                                {modelError && (
                                    <div className="p-3 rounded-xl text-sm font-medium flex items-center gap-2 bg-red-50 text-red-700 border border-red-200">
                                        <X size={16} /> {modelError}
                                    </div>
                                )}

                                {/* Step 2: Model Selector (appears after fetch) */}
                                {providerModels.length > 0 && (
                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                            Step 2 — Select Model
                                            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                <CircleDollarSign size={12} /> Cheapest auto-selected
                                            </span>
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={editModels[id] || ''}
                                                onChange={(e) => setEditModels(prev => ({ ...prev, [id]: e.target.value }))}
                                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#13c8ec] focus:ring-2 focus:ring-[#13c8ec]/20 outline-none text-sm font-medium appearance-none bg-white transition-all"
                                            >
                                                {providerModels.map(m => (
                                                    <option key={m} value={m}>
                                                        {m} {m === pickCheapestModel(providerModels) ? ' ⭐ cheapest' : ''}
                                                    </option>
                                                ))}
                                            </select>
                                            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                        </div>
                                        <p className="mt-1.5 text-xs text-slate-400">
                                            {providerModels.length} models available — sorted cheapest first
                                        </p>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex flex-wrap gap-3 pt-2">
                                    <button
                                        onClick={() => handleSave(id)}
                                        disabled={!editKeys[id]?.trim() || !editModels[id]}
                                        className="px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        Save Configuration
                                    </button>
                                    <button
                                        onClick={() => handleTest(id)}
                                        disabled={!editKeys[id]?.trim() || !editModels[id] || testing[id]}
                                        className="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition-all disabled:opacity-40 flex items-center gap-2"
                                    >
                                        {testing[id] ? <Loader2 size={14} className="animate-spin" /> : null}
                                        Test Connection
                                    </button>
                                    {isConfigured && (
                                        <button
                                            onClick={() => handleRemove(id)}
                                            className="px-5 py-2.5 rounded-full bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 transition-all flex items-center gap-2"
                                        >
                                            <Trash2 size={14} /> Remove
                                        </button>
                                    )}
                                </div>

                                {/* Test Result */}
                                {testResult && (
                                    <div className={`p-3 rounded-xl text-sm font-medium flex items-center gap-2 ${testResult.success ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                                        }`}>
                                        {testResult.success ? <Check size={16} /> : <X size={16} />}
                                        {testResult.message}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="h-20" />
        </div>
    );
}
