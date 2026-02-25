/**
 * Multi-AI Service
 * 
 * Supports: Gemini, ChatGPT (OpenAI), Claude (Anthropic), Grok (xAI)
 * Each user stores their own API key in localStorage.
 * Models are fetched dynamically from each provider's API.
 */

const STORAGE_KEY = 'antigravity_ai_config';

const PROVIDERS = {
    gemini: {
        name: 'Gemini',
        color: '#4285F4',
        icon: 'sparkles',
    },
    openai: {
        name: 'ChatGPT',
        color: '#10A37F',
        icon: 'message-square',
    },
    claude: {
        name: 'Claude',
        color: '#D97706',
        icon: 'brain',
    },
    grok: {
        name: 'Grok',
        color: '#1DA1F2',
        icon: 'zap',
    },
};

export { PROVIDERS };

// ====== Model Cost Ranking (lower = cheaper) ======
// Used to auto-select the cheapest available model
const COST_RANK = {
    // Gemini — free tier flash models are cheapest
    'gemini-2.0-flash-lite': 1,
    'gemini-2.0-flash': 2,
    'gemini-1.5-flash': 2,
    'gemini-1.5-flash-8b': 1,
    'gemini-2.5-flash-preview': 3,
    'gemini-1.5-pro': 5,
    'gemini-2.5-pro-preview': 6,
    // OpenAI
    'gpt-4o-mini': 1,
    'gpt-4.1-mini': 1,
    'gpt-4.1-nano': 0,
    'gpt-3.5-turbo': 1,
    'gpt-4o': 3,
    'gpt-4.1': 3,
    'gpt-4-turbo': 4,
    'o3-mini': 2,
    'o4-mini': 2,
    // Claude
    'claude-3-5-haiku': 1,
    'claude-3-haiku': 1,
    'claude-sonnet-4': 3,
    'claude-3-5-sonnet': 3,
    'claude-3-opus': 6,
    // Grok
    'grok-3-mini': 1,
    'grok-2': 2,
    'grok-3': 4,
};

function getCostRank(modelId) {
    // Try exact match first
    if (COST_RANK[modelId] !== undefined) return COST_RANK[modelId];
    // Try prefix match (for dated model variants like "gpt-4o-mini-2024-07-18")
    for (const [key, rank] of Object.entries(COST_RANK)) {
        if (modelId.startsWith(key)) return rank;
    }
    // Unknown models get mid-tier cost
    return 5;
}

export function pickCheapestModel(models) {
    if (!models || models.length === 0) return null;
    return [...models].sort((a, b) => getCostRank(a) - getCostRank(b))[0];
}

// ====== Dynamic Model Fetching ======

async function fetchGeminiModels(apiKey) {
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
    const data = await res.json();
    // Filter to only generative models that support generateContent
    return (data.models || [])
        .filter(m => m.supportedGenerationMethods?.includes('generateContent'))
        .map(m => m.name.replace('models/', ''))
        .sort((a, b) => getCostRank(a) - getCostRank(b));
}

async function fetchOpenAIModels(apiKey) {
    const res = await fetch('https://api.openai.com/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
    const data = await res.json();
    // Filter to chat models only
    const chatPrefixes = ['gpt-4', 'gpt-3.5', 'o1', 'o3', 'o4'];
    return (data.data || [])
        .map(m => m.id)
        .filter(id => chatPrefixes.some(p => id.startsWith(p)))
        .filter(id => !id.includes('instruct') && !id.includes('realtime') && !id.includes('audio') && !id.includes('search'))
        .sort((a, b) => getCostRank(a) - getCostRank(b));
}

async function fetchClaudeModels(apiKey) {
    // Anthropic has a models list endpoint
    try {
        const res = await fetch('https://api.anthropic.com/v1/models', {
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true',
            },
        });
        if (res.ok) {
            const data = await res.json();
            return (data.data || [])
                .map(m => m.id)
                .sort((a, b) => getCostRank(a) - getCostRank(b));
        }
    } catch { /* fall through */ }
    // Fallback: return known models if API doesn't support listing
    return [
        'claude-3-5-haiku-20241022',
        'claude-sonnet-4-20250514',
        'claude-3-5-sonnet-20241022',
        'claude-3-opus-20240229',
    ];
}

async function fetchGrokModels(apiKey) {
    const res = await fetch('https://api.x.ai/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`Grok API error: ${res.status}`);
    const data = await res.json();
    return (data.data || [])
        .map(m => m.id)
        .filter(id => id.startsWith('grok'))
        .sort((a, b) => getCostRank(a) - getCostRank(b));
}

const MODEL_FETCHERS = {
    gemini: fetchGeminiModels,
    openai: fetchOpenAIModels,
    claude: fetchClaudeModels,
    grok: fetchGrokModels,
};

export async function fetchModels(providerId, apiKey) {
    const fetcher = MODEL_FETCHERS[providerId];
    if (!fetcher) throw new Error(`Unknown provider: ${providerId}`);
    return fetcher(apiKey);
}

// ====== Config Management (localStorage) ======

export function getAIConfig() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : { activeProvider: null, providers: {} };
    } catch {
        return { activeProvider: null, providers: {} };
    }
}

export function saveAIConfig(config) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function setProviderKey(providerId, apiKey, model) {
    const config = getAIConfig();
    config.providers[providerId] = {
        apiKey,
        model: model || '',
    };
    saveAIConfig(config);
}

export function setActiveProvider(providerId) {
    const config = getAIConfig();
    config.activeProvider = providerId;
    saveAIConfig(config);
}

export function removeProviderKey(providerId) {
    const config = getAIConfig();
    delete config.providers[providerId];
    if (config.activeProvider === providerId) config.activeProvider = null;
    saveAIConfig(config);
}

// ====== Prompt Builder ======

function buildPrompt(completedGoals, journalEntry, pendingGoals) {
    const completed = completedGoals.slice(0, 8).map((g, i) => `${i + 1}. ${g.title}`).join('\n');
    const pending = pendingGoals.slice(0, 8).map((g, i) => `${i + 1}. ${g.title}`).join('\n');

    return `You are "Astral Coach" — an elite, punchy study mentor. Be EXTREMELY brief.

DONE: ${completed || 'None yet.'}
JOURNAL: ${journalEntry || 'Empty.'}
PENDING: ${pending || 'None.'}

RULES:
- Use **bold** for key words and *italic* for emphasis
- MAX 5 bullet points total
- Each bullet = 1 short sentence (under 15 words)
- Use emoji sparingly (1-2 max)
- Start with a 1-line vibe check on their progress

FORMAT:
## ⚡ Vibe Check
(1 sentence)

## 🎯 Do This Next
- **bold key action** short instruction
- **bold key action** short instruction
- **bold key action** short instruction`;
}

// ====== Provider Adapters ======

async function callGemini(apiKey, model, prompt) {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(apiKey);
    const genModel = genAI.getGenerativeModel({ model });
    const result = await genModel.generateContent(prompt);
    return result.response.text();
}

async function callOpenAI(apiKey, model, prompt) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 1024,
        }),
    });
    if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
    const data = await res.json();
    return data.choices[0].message.content;
}

async function callClaude(apiKey, model, prompt) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
            model,
            max_tokens: 1024,
            messages: [{ role: 'user', content: prompt }],
        }),
    });
    if (!res.ok) throw new Error(`Claude API error: ${res.status}`);
    const data = await res.json();
    return data.content[0].text;
}

async function callGrok(apiKey, model, prompt) {
    const res = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 1024,
        }),
    });
    if (!res.ok) throw new Error(`Grok API error: ${res.status}`);
    const data = await res.json();
    return data.choices[0].message.content;
}

const ADAPTERS = { gemini: callGemini, openai: callOpenAI, claude: callClaude, grok: callGrok };

// ====== Main API ======

export async function generateCoachInsights(completedGoals, journalEntry, pendingGoals) {
    const config = getAIConfig();
    const providerId = config.activeProvider;
    if (!providerId) throw new Error('No AI provider configured. Go to AI Settings to set up your API key.');

    const providerConfig = config.providers[providerId];
    if (!providerConfig?.apiKey) throw new Error(`No API key found for ${PROVIDERS[providerId].name}. Go to AI Settings.`);

    const prompt = buildPrompt(completedGoals, journalEntry, pendingGoals);
    const adapter = ADAPTERS[providerId];
    if (!adapter) throw new Error(`Unknown provider: ${providerId}`);

    return adapter(providerConfig.apiKey, providerConfig.model, prompt);
}

export async function testConnection(providerId, apiKey, model) {
    const adapter = ADAPTERS[providerId];
    if (!adapter) throw new Error(`Unknown provider: ${providerId}`);
    try {
        const result = await adapter(apiKey, model, 'Say "Connection successful!" in exactly those words.');
        return { success: true, message: result.slice(0, 100) };
    } catch (err) {
        return { success: false, message: err.message };
    }
}

export async function generateFlashcards(topicTitle, category) {
    const config = getAIConfig();
    const providerId = config.activeProvider;
    if (!providerId) throw new Error('No AI provider configured.');

    const providerConfig = config.providers[providerId];
    if (!providerConfig?.apiKey) throw new Error(`No API key found for ${PROVIDERS[providerId].name}.`);

    const prompt = `Generate exactly 8 study flashcards for the topic: "${topicTitle}" (Category: ${category}).

Each flashcard should have a clear question and a concise answer. Return ONLY a valid JSON array, nothing else.

Format:
[
  {"question": "What is...?", "answer": "It is..."},
  {"question": "Explain...", "answer": "This means..."}
]

Make the questions progressively harder. Include definition, application, and analysis questions.`;

    const adapter = ADAPTERS[providerId];
    const result = await adapter(providerConfig.apiKey, providerConfig.model, prompt);

    // Parse JSON from response
    try {
        const jsonMatch = result.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        return JSON.parse(result);
    } catch (e) {
        // Fallback: create simple cards from the text
        return [
            { question: `What is ${topicTitle}?`, answer: result.slice(0, 200) },
            { question: `Why is ${topicTitle} important?`, answer: 'Review your notes for this topic.' },
        ];
    }
}

export async function generateQuiz(topicTitle, category) {
    const config = getAIConfig();
    const providerId = config.activeProvider;
    if (!providerId) throw new Error('No AI provider configured.');

    const providerConfig = config.providers[providerId];
    if (!providerConfig?.apiKey) throw new Error(`No API key found for ${PROVIDERS[providerId].name}.`);

    const prompt = `Generate exactly 6 multiple-choice quiz questions for the topic: "${topicTitle}" (Category: ${category}).

Each question should have 4 options and one correct answer. Return ONLY a valid JSON array, nothing else.

Format:
[
  {"question": "What is...?", "options": ["A", "B", "C", "D"], "correct": 0},
  {"question": "Which of...?", "options": ["A", "B", "C", "D"], "correct": 2}
]

The "correct" field is the 0-based index of the correct option. Make questions progressively harder.`;

    const adapter = ADAPTERS[providerId];
    const result = await adapter(providerConfig.apiKey, providerConfig.model, prompt);

    try {
        const jsonMatch = result.match(/\[[\s\S]*\]/);
        if (jsonMatch) return JSON.parse(jsonMatch[0]);
        return JSON.parse(result);
    } catch (e) {
        return [
            { question: `What is ${topicTitle}?`, options: ['A concept', 'A place', 'A tool', 'A method'], correct: 0 },
        ];
    }
}
