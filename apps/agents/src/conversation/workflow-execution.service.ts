import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  Logger
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WorkflowExecution } from '../models/workflow-execution.model';
import { ConversationMessage } from '../models/conversation-message.model';
import { VariableSnapshot } from '../models/variable-snapshot.model';
import {
  StartExecutionDto,
  CompleteExecutionDto,
  TrackNodeExecutionDto,
  ExecutionResponseDto,
  ExecutionStatsDto
} from '../dto/workflow-execution.dto';
import { GetConversationsFilterDto } from '../dto/conversation.dto';
import { Op } from 'sequelize';

@Injectable()
export class WorkflowExecutionService {
  private readonly logger = new Logger(WorkflowExecutionService.name);

  constructor(
    @InjectModel(WorkflowExecution)
    private workflowExecutionModel: typeof WorkflowExecution,
    @InjectModel(ConversationMessage)
    private conversationMessageModel: typeof ConversationMessage
  ) { }

  // Start a new workflow execution
  async startExecution(
    dto: StartExecutionDto
  ): Promise<ExecutionResponseDto> {
    try {
      const sessionId =
        dto.sessionId ||
        `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const execution = await this.workflowExecutionModel.create({
        agentId: dto.agentId,
        workflowId: dto.workflowId,
        userId: dto.userId,
        projectId: dto.projectId,
        sessionId,
        status: 'running',
        startedAt: new Date(),
        executionPath: [],
        metadata: dto.metadata || {}
      } as any);

      this.logger.log(
        `Started execution ${execution.id} for agent ${dto.agentId}`
      );
      return this.mapToDto(execution);
    } catch (error) {
      this.logger.error(
        `Error starting execution: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException('Failed to start execution');
    }
  }

  // Complete an execution
  async completeExecution(
    dto: CompleteExecutionDto
  ): Promise<ExecutionResponseDto> {
    try {
      const execution = await this.workflowExecutionModel.findByPk(
        dto.executionId
      );

      if (!execution) {
        throw new NotFoundException(
          `Execution with ID ${dto.executionId} not found`
        );
      }

      await execution.update({
        status: dto.status,
        completedAt: new Date(),
        errorMessage: dto.errorMessage
      });

      this.logger.log(
        `Completed execution ${dto.executionId} with status ${dto.status}`
      );
      return this.mapToDto(execution);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error completing execution: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException(
        'Failed to complete execution'
      );
    }
  }

  // Track node execution
  async trackNodeExecution(dto: TrackNodeExecutionDto): Promise<void> {
    try {
      const execution = await this.workflowExecutionModel.findByPk(
        dto.executionId
      );

      if (!execution) {
        throw new NotFoundException(
          `Execution with ID ${dto.executionId} not found`
        );
      }

      const executionPath = execution.executionPath || [];
      executionPath.push({
        nodeId: dto.nodeId,
        nodeType: dto.nodeType,
        timestamp: dto.timestamp || new Date()
      });

      await execution.update({ executionPath });

      this.logger.debug(
        `Tracked node ${dto.nodeId} for execution ${dto.executionId}`
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error tracking node execution: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException(
        'Failed to track node execution'
      );
    }
  }

  // Get execution by ID
  async getExecutionById(executionId: string): Promise<ExecutionResponseDto> {
    try {
      const execution =
        await this.workflowExecutionModel.findByPk(executionId);

      if (!execution) {
        throw new NotFoundException(
          `Execution with ID ${executionId} not found`
        );
      }

      return this.mapToDto(execution);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching execution: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException('Failed to fetch execution');
    }
  }

  // Get executions by agent with filters
  async getExecutionsByAgent(
    filters: GetConversationsFilterDto
  ): Promise<{
    data: ExecutionResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 20;
      const offset = (page - 1) * limit;

      const whereClause: any = {
        agentId: filters.agentId
      };

      if (filters.status) {
        whereClause.status = filters.status;
      }

      if (filters.userId) {
        whereClause.userId = filters.userId;
      }

      if (filters.startDate || filters.endDate) {
        whereClause.startedAt = {};
        if (filters.startDate) {
          whereClause.startedAt[Op.gte] = filters.startDate;
        }
        if (filters.endDate) {
          whereClause.startedAt[Op.lte] = filters.endDate;
        }
      }

      const { rows, count } =
        await this.workflowExecutionModel.findAndCountAll({
          where: whereClause,
          order: [['startedAt', 'DESC']],
          limit,
          offset
        });

      return {
        data: rows.map((row) => this.mapToDto(row)),
        total: count,
        page,
        limit
      };
    } catch (error) {
      this.logger.error(
        `Error fetching executions: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException(
        'Failed to fetch executions'
      );
    }
  }

  // Get execution stats
  async getExecutionStats(
    agentId: string,
    projectId: string
  ): Promise<ExecutionStatsDto> {
    try {
      const whereClause = { agentId, projectId };

      const [
        totalConversations,
        runningConversations,
        completedConversations,
        errorConversations,
        abandonedConversations
      ] = await Promise.all([
        this.workflowExecutionModel.count({ where: whereClause }),
        this.workflowExecutionModel.count({
          where: { ...whereClause, status: 'running' }
        }),
        this.workflowExecutionModel.count({
          where: { ...whereClause, status: 'completed' }
        }),
        this.workflowExecutionModel.count({
          where: { ...whereClause, status: 'error' }
        }),
        this.workflowExecutionModel.count({
          where: { ...whereClause, status: 'abandoned' }
        })
      ]);

      // Calculate average duration for completed conversations
      const completedExecutions =
        await this.workflowExecutionModel.findAll({
          where: {
            ...whereClause,
            status: 'completed',
            completedAt: { [Op.ne]: null }
          },
          attributes: ['startedAt', 'completedAt']
        });

      let averageDuration: number | undefined;
      if (completedExecutions.length > 0) {
        const totalDuration = completedExecutions.reduce(
          (sum, exec) => {
            const duration =
              new Date(exec.completedAt!).getTime() -
              new Date(exec.startedAt).getTime();
            return sum + duration;
          },
          0
        );
        averageDuration = Math.round(
          totalDuration / completedExecutions.length / 1000
        ); // in seconds
      }

      // Get total messages count
      const totalMessages = await this.conversationMessageModel.count({
        include: [
          {
            model: WorkflowExecution,
            as: 'execution',
            where: whereClause,
            attributes: []
          }
        ]
      });

      return {
        totalConversations,
        runningConversations,
        completedConversations,
        errorConversations,
        abandonedConversations,
        averageDuration,
        totalMessages
      };
    } catch (error) {
      this.logger.error(
        `Error fetching execution stats: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException(
        'Failed to fetch execution stats'
      );
    }
  }

  // Abandon old running executions (cron job helper)
  async abandonOldExecutions(olderThanHours: number = 24): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setHours(cutoffDate.getHours() - olderThanHours);

      const [affectedCount] = await this.workflowExecutionModel.update(
        { status: 'abandoned' },
        {
          where: {
            status: 'running',
            startedAt: { [Op.lt]: cutoffDate }
          }
        }
      );

      this.logger.log(`Abandoned ${affectedCount} old executions`);
      return affectedCount;
    } catch (error) {
      this.logger.error(
        `Error abandoning old executions: ${error.message}`,
        error.stack
      );
      throw new InternalServerErrorException(
        'Failed to abandon old executions'
      );
    }
  }

  // Helper method to map model to DTO
  private mapToDto(execution: WorkflowExecution): ExecutionResponseDto {
    return {
      id: execution.id,
      agentId: execution.agentId,
      workflowId: execution.workflowId,
      sessionId: execution.sessionId,
      userId: execution.userId,
      projectId: execution.projectId,
      status: execution.status,
      startedAt: execution.startedAt,
      completedAt: execution.completedAt,
      executionPath: execution.executionPath,
      metadata: execution.metadata,
      errorMessage: execution.errorMessage,
      createdAt: execution.createdAt,
      updatedAt: execution.updatedAt
    };
  }
}
