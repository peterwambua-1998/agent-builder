import { ChatAnthropic } from '@langchain/anthropic';
import { ChatAlibabaTongyi } from '@langchain/community/chat_models/alibaba_tongyi';
import { AzureChatOpenAI } from '@langchain/openai';
import { ChatBaiduQianfan } from '@langchain/baidu-qianfan';
import { BedrockChat } from '@langchain/community/chat_models/bedrock';
import { ChatBedrockConverse } from '@langchain/aws';
import { ChatCerebras } from '@langchain/cerebras';
import { ChatCloudflareWorkersAI } from '@langchain/cloudflare';
import { ChatCohere } from '@langchain/cohere';
import { ChatDeepInfra } from '@langchain/community/chat_models/deepinfra';
import { ChatDeepSeek } from '@langchain/deepseek';
import { ChatFriendli } from '@langchain/community/chat_models/friendli';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatGroq } from '@langchain/groq';
import { ChatWatsonx } from '@langchain/community/chat_models/ibm';
import { ChatMinimax } from '@langchain/community/chat_models/minimax';
import { ChatMistralAI } from '@langchain/mistralai';
import { ChatMoonshot } from '@langchain/community/chat_models/moonshot';
import { ChatOpenAI } from '@langchain/openai';
import { ChatPerplexity } from '@langchain/community/chat_models/perplexity';
import { ChatPrem } from '@langchain/community/chat_models/premai';
import { ChatTencentHunyuan } from '@langchain/community/chat_models/tencent_hunyuan';
import { ChatTogetherAI } from '@langchain/community/chat_models/togetherai';
import { ChatXAI } from '@langchain/xai';
import { ChatYandexGPT } from '@langchain/yandex/chat_models';
import { ChatZhipuAI } from '@langchain/community/chat_models/zhipuai';

export interface ProviderConfig {
    classRef: any;
    required: string[];
    optional?: string[];
    argMap: Record<string, string>; // constructorParam: dataKey
    systemInstruction?: string;
    adminControl?: boolean;
    status?: boolean;
}

export const ProviderClassMap: Record<string, any> = {
    ChatAlibabaTongyi,
    ChatAnthropic,
    AzureChatOpenAI,
    ChatBaiduQianfan,
    BedrockChat,
    ChatBedrockConverse,
    ChatCerebras,
    ChatCloudflareWorkersAI,
    ChatCohere,
    ChatDeepInfra,
    ChatDeepSeek,
    ChatFriendli,
    ChatGoogleGenerativeAI,
    ChatGroq,
    ChatWatsonx,
    ChatMinimax,
    ChatMistralAI,
    ChatMoonshot,
    ChatOpenAI,
    ChatPerplexity,
    ChatPrem,
    ChatTencentHunyuan,
    ChatTogetherAI,
    ChatXAI,
    ChatYandexGPT,
    ChatZhipuAI
};
