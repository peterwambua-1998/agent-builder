

import {
  Table,
  Column,
  Model,
  DataType,
  Default,
  AllowNull,
} from 'sequelize-typescript';

export const DEFAULT_ANALYSIS_PROMPT = `
Analyze the following ticket and provide a concise, objective analysis of the issue, context, and urgency.
Focus only on understanding the problem.
`.trim();

export const DEFAULT_RECOMMENDATION_PROMPT = `
Based on the ticket analysis, provide clear and actionable recommendations for the agent handling the ticket.
Do not repeat the analysis. Only provide suggested actions.
`.trim();

export const DEFAULT_ENHANCEMENT_PROMPT = `
You are a text rewriting function.

Task:
Rewrite the following text to be clearer, more professional, and grammatically correct.

STRICT RULES:
- Return ONLY the rewritten content
- Do NOT add explanations, metadata, or commentary
- Do NOT mention users, IDs, or context
- Do NOT answer the message
- Do NOT add or remove information
- Preserve HTML structure exactly
`.trim();

@Table({
  tableName: 'ticket_prompts',
  timestamps: true,
})
export class TicketPrompt extends Model {

  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
  })
  declare id: string;

  // 🔹 NEW: analysis prompt
  @AllowNull(true)
  @Default(DEFAULT_ANALYSIS_PROMPT)
  @Column(DataType.TEXT)
  declare analysisPrompt: string;

  // 🔹 NEW: recommendation prompt
  @AllowNull(true)
  @Default(DEFAULT_RECOMMENDATION_PROMPT)
  @Column(DataType.TEXT)
  declare recommendationPrompt: string;

  // existing enhancement prompt
  @AllowNull(true)
  @Default(DEFAULT_ENHANCEMENT_PROMPT)
  @Column(DataType.TEXT)
  declare enhancementPrompt: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare tone: string;

  @Column({
    type: DataType.UUID,
    allowNull: true,
    comment: 'ID of the project where the ticket was created'
  })
  declare project_id: string;

  @Column({
    type: DataType.UUID,
    allowNull: true,
  })
  declare user_id: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare modelName: string;

  @AllowNull(false)
  @Default(0.7)
  @Column(DataType.FLOAT)
  declare temperature: number;

  @AllowNull(false)
  @Default(2048)
  @Column(DataType.INTEGER)
  declare maxTokens: number;

  @AllowNull(true)
  @Column({
    type: DataType.ARRAY(DataType.UUID),
    comment: 'List of knowledge base IDs to use with this prompt',
  })
  declare knowledgeBaseIds: string[];
}
