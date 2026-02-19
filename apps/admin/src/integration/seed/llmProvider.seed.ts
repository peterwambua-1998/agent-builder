export const LLM_PROVIDERS = {
    alibaba: {
        classRef: 'ChatAlibabaTongyi',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxRetries', 'maxTokens'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            alibabaApiKey: 'apiKey',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    anthropic: {
        classRef: 'ChatAnthropic',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxRetries', 'maxTokens'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            anthropicApiKey: 'apiKey',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    azure: {
        classRef: 'AzureChatOpenAI',
        required: [
            'model',
            'apiKey',
            'instanceName',
            'deploymentName',
            'version'
        ],
        optional: ['temperature', 'maxRetries', 'maxTokens'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            azureOpenAIApiKey: 'apiKey',
            azureOpenAIApiInstanceName: 'instanceName',
            azureOpenAIApiDeploymentName: 'deploymentName',
            azureOpenAIApiVersion: 'version',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    baidu: {
        classRef: 'ChatBaiduQianfan',
        required: ['accessKey', 'secretKey', 'model'],
        optional: ['temperature', 'maxRetries'],
        argMap: {
            qianfanAccessKey: 'accessKey',
            qianfanSecretKey: 'secretKey',
            model: 'model',
            temperature: 'temperature',
            maxRetries: 'maxRetries'
        }
    },
    'amazon bedrock': {
        classRef: 'BedrockChat',
        required: ['model', 'accessKey', 'secretKey', 'region'],
        optional: ['temperature', 'maxRetries', 'maxTokens'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            credentials: 'credentials',
            region: 'region',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    'amazon bedrock converse': {
        classRef: 'ChatBedrockConverse',
        required: ['model', 'accessKey', 'secretKey', 'region'],
        optional: ['temperature', 'maxRetries', 'maxTokens'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            credentials: 'credentials',
            region: 'region',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    cerebras: {
        classRef: 'ChatCerebras',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxRetries', 'maxTokens'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    'cloudflare workers ai': {
        classRef: 'ChatCloudflareWorkersAI',
        required: ['model', 'apiKey', 'accountId'],
        optional: ['temperature', 'maxRetries', 'maxTokens'],
        argMap: {
            model: 'model',
            cloudflareApiToken: 'apiKey',
            cloudflareAccountId: 'accountId',
            temperature: 'temperature',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    cohere: {
        classRef: 'ChatCohere',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxRetries: 'maxRetries'
        }
    },
    deepseek: {
        classRef: 'ChatDeepSeek',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },

    friendli: {
        classRef: 'ChatFriendli',
        required: ['model', 'apiKey', 'team'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            friendliToken: 'apiKey',
            friendliTeam: 'team',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    'google genai': {
        classRef: 'ChatGoogleGenerativeAI',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    groq: {
        classRef: 'ChatGroq',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    'ibm watsonx.ai': {
        classRef: 'ChatWatsonx',
        required: ['model', 'apiKey', 'serviceUrl', 'version'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            watsonApiKey: 'apiKey',
            serviceUrl: 'serviceUrl',
            version: 'version',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    minimax: {
        classRef: 'ChatMinimax',
        required: ['model', 'apiKey', 'groupId'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            minimaxApiKey: 'apiKey',
            minimaxGroupId: 'groupId',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    mistralai: {
        classRef: 'ChatMistralAI',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    moonshot: {
        classRef: 'ChatMoonshot',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    openai: {
        classRef: 'ChatOpenAI',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    perplexity: {
        classRef: 'ChatPerplexity',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxTokens: 'maxTokens',
            maxRetries: 'maxRetries'
        }
    },
    premai: {
        classRef: 'ChatPrem',
        required: ['model', 'apiKey', 'projectId'],
        optional: ['temperature', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            project_id: 'projectId',
            maxRetries: 'maxRetries'
        }
    },
    'tencent hunyuan': {
        classRef: 'ChatTencentHunyuan',
        required: ['model', 'accessKey', 'secretKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            tencentSecretId: 'secretKey',
            tencentSecretKey: 'accessKey',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    together: {
        classRef: 'ChatTogetherAI',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            togetherAIApiKey: 'apiKey',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    xai: {
        classRef: 'ChatXAI',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    yandexgpt: {
        classRef: 'ChatYandexGPT',
        required: ['model', 'apiKey', 'folderID'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            folderID: 'folderID',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    },
    zhipuai: {
        classRef: 'ChatZhipuAI',
        required: ['model', 'apiKey'],
        optional: ['temperature', 'maxTokens', 'maxRetries'],
        argMap: {
            model: 'model',
            temperature: 'temperature',
            apiKey: 'apiKey',
            maxRetries: 'maxRetries',
            maxTokens: 'maxTokens'
        }
    }
};

export const providersIconUrl: Record<string, string> = {
    alibaba:
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/alibabacloud.svg',
    anthropic:
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/anthropic.svg',
    azure: 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/microsoftazure.svg',
    baidu: 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/baidu.svg',
    'amazon bedrock':
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/amazonaws.svg',
    'amazon bedrock converse':
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/amazonaws.svg',
    cerebras:
        'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Cerebras_logo.svg/512px-Cerebras_logo.svg.png?20221114201530',
    'cloudflare workers ai':
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/cloudflare.svg',
    cohere: 'https://avatars.githubusercontent.com/u/54850923?s=200&v=4',
    deepseek:
        'data:image/png;base64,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',
    friendli: 'https://avatars.githubusercontent.com/u/158434881?s=200&v=4',
    'google genai':
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/google.svg',
    groq: 'https://raw.githubusercontent.com/RMNCLDYO/groq-ai-toolkit/main/.github/groq-logo.png',
    'ibm watsonx.ai':
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/ibm.svg',
    minimax: 'https://cdn.simpleicons.org/minimax',
    mistralai:
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/mistralai.svg',
    moonshot: 'https://avatars.githubusercontent.com/u/129152888?s=200&v=4',
    openai: 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/openai.svg',
    perplexity:
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/perplexity.svg',
    premai: 'https://blog.premai.io/content/images/2025/09/favicon--2-.png',
    'tencent hunyuan':
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/tencentqq.svg',
    together: 'https://avatars.githubusercontent.com/u/130141182?s=200&v=4',
    xai: 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/x.svg',
    yandexgpt:
        'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/yandexcloud.svg',
    huggingface: 'https://cdn.simpleicons.org/huggingface',

    zhipuai:
        'data:image/png;base64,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'
};

export type Provider =
    | 'cohere'
    | 'anthropic'
    | 'cerebras'
    | 'deepseek'
    | 'alibaba'
    | 'azure'
    | 'baidu'
    | 'amazon bedrock'
    | 'amazon bedrock converse'
    | 'cloudflare workers ai'
    | 'friendli'
    | 'google genai'
    | 'groq'
    | 'ibm watsonx.ai'
    | 'minimax'
    | 'mistralai'
    | 'moonshot'
    | 'openai'
    | 'perplexity'
    | 'premai'
    | 'tencent hunyuan'
    | 'together'
    | 'xai'
    | 'yandexgpt'
    | 'zhipuai';

export const PROVIDER_MODELS: Record<string, string[]> = {
    alibaba: ['qwen-plus', 'qwen-max', 'qwen-turbo'],

    azure: [
        'gpt-4o',
        'gpt-4o-mini',
        'gpt-35-turbo',
        'gpt-4-turbo'
    ],

    baidu: [
        'ERNIE-Bot-turbo',
        'Llama-2-7b-chat',
        'Llama-2-13b-chat',
        'Qianfan-BLOOMZ-7B-compressed'
    ],

    'amazon bedrock': [
        'anthropic.claude-3-sonnet',
        'meta.llama3-70b',
        'amazon.titan-text',
        'mistral.mistral-large'
    ],

    'amazon bedrock converse': [
        'anthropic.claude-3-sonnet',
        'meta.llama3-8b',
        'amazon.titan-text-lite',
        'mistral.mistral-small'
    ],

    'cloudflare workers ai': [
        'llama2-7b',
        'mixtral-8x7b',
        'bert-base',
        'qwen2-7b'
    ],


    friendli: [
        'friendli-7b',
        'friendli-13b',
        'friendli-pro',
        'friendli-ultra'
    ],

    'ibm watsonx.ai': [
        'granite-3.0',
        'granite-20b',
        'granite-instruct',
        'granite-embed'
    ],

    minimax: ['abab5.5-chat', 'abab5.5-text', 'abab6-chat', 'abab-mini'],

    mistralai: [
        'mistral-small',
        'mistral-medium',
        'mistral-large',
        'mixtral-8x22b'
    ],

    moonshot: [
        'moonshot-v1-8k',
        'moonshot-v1-32k',
        'moonshot-v1-128k',
        'moonshot-v1-pro'
    ],

    perplexity: [
        'pplx-7b-chat',
        'pplx-70b-instruct',
        'pplx-llama3-8b',
        'pplx-llama3-70b'
    ],

    'tencent hunyuan': [
        'hunyuan-lite',
        'hunyuan-standard',
        'hunyuan-pro',
        'hunyuan-vision'
    ],

    together: [
        'together-llama3-8b',
        'together-llama3-70b',
        'together-mixtral',
        'together-gpt-j'
    ],

    xai: ['grok-1', 'grok-1.5', 'grok-mini', 'grok-pro'],

    yandexgpt: [
        'yandexgpt-lite',
        'yandexgpt-medium',
        'yandexgpt-pro',
        'yandexgpt-vision'
    ],

    zhipuai: ['glm-4', 'glm-3-turbo', 'glm-4-air', 'glm-math']
};

/*
* Set of providers that have a public Api to list possible models
* */

export const REMOTE_PROVIDERS = new Set<string>([
    'openai',
    'cohere',
    'anthropic',
    'groq',
    'mistralai',
    'deepseek',
    'google genai',
    'cerebras',
    'premai',
    'huggingface'
]);


