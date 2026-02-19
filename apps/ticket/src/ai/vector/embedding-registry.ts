// embedding-registry.ts
import { HuggingFaceInferenceEmbeddings } from '@langchain/community/embeddings/hf';
import { OllamaEmbeddings } from '@langchain/ollama';
import { OpenAIEmbeddings } from '@langchain/openai';
import { CohereEmbeddings } from '@langchain/cohere';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { MistralAIEmbeddings } from '@langchain/mistralai';

export const EMBEDDING_REGISTRY = {
    huggingface: (modelName: string, apiKey?: string) =>
        new HuggingFaceInferenceEmbeddings({
            apiKey: apiKey ?? process.env.HF_API_KEY,
            provider: 'hf-inference',
            model: modelName
        }),

    ollama: (modelName: string) =>
        new OllamaEmbeddings({
            model: modelName,
            baseUrl: 'http://localhost:11434'
        }),

    openai: (modelName: string, apiKey?: string) =>
        new OpenAIEmbeddings({
            apiKey: apiKey ?? process.env.OPENAI_API_KEY,
            model: modelName
        }),

    cohere: (modelName: string, apiKey?: string) =>
        new CohereEmbeddings({
            apiKey: apiKey ?? process.env.COHERE_API_KEY,
            model: modelName
        }),

    'google genai': (modelName: string, apiKey?: string) =>
        new GoogleGenerativeAIEmbeddings({
            apiKey: apiKey ?? process.env.GOOGLE_API_KEY,
            model: modelName
        }),

    mistralai: (modelName: string, apiKey?: string) =>
        new MistralAIEmbeddings({
            apiKey: apiKey ?? process.env.MISTRAL_API_KEY,
            model: modelName
        })
};
