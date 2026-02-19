import { Injectable } from '@nestjs/common';
// import { DocuemtRagAgent } from './langchain-agent';
import { ModernRagAgent } from './langgraph-agent';
import { NewAgent } from './new-agent';

export interface CartConfig {
    showAddToCartButton?: boolean;
    addToCartButtonLabel?: string;
    cartVariableId?: string;
}

export interface KnowledgeQueryRequest {
    question: string;
    projectId: string;
    userId: string;
    selectedKnowledgeBases: string[];
    includeCatalog: boolean;
    sessionId: string;
    instructions?: string;
    selectedModel: string;
    temperature: number;
    cartConfig?: CartConfig;
}

export interface KnowledgeQueryResponse {
    answer: string;
    // sources: Array<{
    //     type: 'data_source' | 'catalog';
    //     id?: string;
    //     title?: string;
    //     excerpt?: string;
    // }>;
    toolsUsed: string[];
}

@Injectable()
export class Chat {
    constructor(
        // private langGraphAgent: RagAgent,
        private newAgent: ModernRagAgent,
        private newAgentProduct: NewAgent,
        // private docuemtRagAgent: DocuemtRagAgent,
    ) {}

    async query(request: KnowledgeQueryRequest): Promise<any> {
        console.log(request.selectedModel);
        if (request.includeCatalog) {
            return await this.newAgentProduct.query(request.question, request.userId, request.projectId, request.selectedModel, request.temperature, request.sessionId);
        }
        return await this.newAgent.query(request);
    }

    async queryTwo(request:any): Promise<any> {
        console.log(request.query);
        return await this.newAgent.query(request.query);
    }
}
