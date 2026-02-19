import { Injectable, Inject } from "@nestjs/common";
import { Tool, Context } from "@rekog/mcp-nest";
import { z } from "zod";
import { ClientProxy } from "@nestjs/microservices";

@Injectable()
export class TicketsTools {
    constructor(
        @Inject('TICKET_SERVICE')
        private readonly ticketsClient: ClientProxy,
        @Inject('KNOWLEDGE_BASE_SERVICE')
        private readonly knowledgeBaseClient: ClientProxy,
    ) { }

    // ==========================================================
    // 1. Fetch Ticket by ID
    // ==========================================================
    @Tool({
        name: "ticket_get_details",  // updated: only letters, digits, underscore
        description: "Fetch detailed ticket information by ticket ID",
        parameters: z.object({
            id: z.string().min(1),
        }),
    })
    async getTicket({ id }: { id: string }, context: Context) {
        const data = await this.ticketsClient.send(
            'tickets-service.tickets.findOne',
            id
        ).toPromise();

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(data, null, 2),
                },
            ],
        };
    }




    // ==========================================================
    // 4. Ticket Conversation History
    // ==========================================================
    @Tool({
        name: "ticket_conversation_history", // updated
        description: "Fetch ticket conversation history",
        parameters: z.object({
            ticketId: z.string().min(1),
        }),
    })
    async getConversation(
        { ticketId }: { ticketId: string },
        context: Context,
    ) {
        const data = await this.ticketsClient.send(
            'tickets-service.ticket-response.conversation',
            { ticketId }
        ).toPromise();

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(data, null, 2),
                },
            ],
        };
    }

    //query the knowledge base service
    @Tool({
        name: "knowledge_base_query",
        description: "Query the knowledge base with a question, user ID, and  knowledge base IDs",
        parameters: z.object({
            query: z.string().min(1),
            userId: z.string().min(1),
            knowledgeBaseIds: z.array(z.string()),
        }),
    })
    async queryKnowledgeBase(
        {
            query,
            userId,
            knowledgeBaseIds,
        }: {
            query: string;
            userId: string;
            knowledgeBaseIds?: string[];
        },
        context: Context,
    ) {
        const results = await this.knowledgeBaseClient
            .send('knowledgeBase.query', {
                query,
                userId,
                knowledgeBaseIds,
            })
            .toPromise();

        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(results, null, 2),
                },
            ],
        };
    }

}
