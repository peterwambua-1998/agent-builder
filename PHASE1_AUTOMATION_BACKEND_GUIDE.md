# Phase 1 Automation & SLA Backend Implementation Guide

This guide provides complete documentation for the backend automation and SLA implementation.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     API Gateway (Port 8080)                  │
│            ticket.gateway.controller.ts (30 endpoints)       │
└────────┬─────────────────────────────────────────────────────┘
         │
         │ TCP Message Patterns
         │
┌────────▼──────────────────────────────────────────────────┐
│            Ticket Service (Port 3017)                      │
├──────────────────────────────────────────────────────────┤
│                                                            │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ Routing Module (Workflow Automation)                │ │
│  ├─────────────────────────────────────────────────────┤ │
│  │ • WorkflowSyncService    (5 methods)                │ │
│  │ • WorkflowExecutorService (all 5 node types)        │ │
│  │ • AutomationController    (9 endpoints)             │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                            │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ SLA Module (SLA Management)                          │ │
│  ├─────────────────────────────────────────────────────┤ │
│  │ • SLAManagerService        (lifecycle methods)       │ │
│  │ • SLACalculatorService     (business hours calc)     │ │
│  │ • SLAAlertService          (threshold alerts)        │ │
│  │ • SLAEscalationService     (auto-escalation)         │ │
│  │ • SLAMonitoringJob         (cron 1 min)              │ │
│  │ • SLAGateway               (WebSocket /sla)          │ │
│  │ • SLAController            (14 endpoints)            │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                            │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ Agent Assistant Module (AI Assistance)              │ │
│  ├─────────────────────────────────────────────────────┤ │
│  │ • AgentAssistantService    (5 operations)           │ │
│  │ • AgentAssistantController (5 endpoints)            │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                            │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ AI Module (LangChain Integration)                   │ │
│  ├─────────────────────────────────────────────────────┤ │
│  │ • TicketAIService (ChatOpenAI gpt-4o-mini)          │ │
│  │   - Sentiment Analysis                              │ │
│  │   - Categorization                                  │ │
│  │   - Keyword Extraction                              │ │
│  │   - Response Generation                             │ │
│  │   - Multi-turn Conversation                         │ │
│  └─────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

## Module Integration

### 1. Adding Agent Assistant Module

In `ticket-service.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { TicketsModule } from './tickets/tickets.module';
import { DatabaseModule } from './database/database.module';
import { AgentAssistantModule } from './agent-assistant/agent-assistant.module';
import { SLAModule } from './sla/sla.module';
import { RoutingModule } from './routing/routing.module';

@Module({
  imports: [
    DatabaseModule,
    TicketsModule,
    AgentAssistantModule,  // Add this
    SLAModule,
    RoutingModule,
  ],
})
export class TicketServiceModule {}
```

### 2. Registering Agent Assistant in Routing Module

Already added to `routing.module.ts`:

```typescript
import { AgentAssistantModule } from '../agent-assistant/agent-assistant.module';

@Module({
  imports: [
    SequelizeModule.forFeature([...]),
    HttpModule,
    EventEmitterModule.forRoot(),
    AIModule,
    AgentAssistantModule,  // Add this
  ],
})
export class RoutingModule {}
```

## Service Integration Points

### 1. Workflow Executor Service

Integrate into `tickets.service.ts.create()`:

```typescript
// In tickets.service.ts
import { WorkflowExecutorService } from '../routing/services/workflow-executor.service';

@Injectable()
export class TicketsService {
  constructor(
    @InjectModel(Ticket) private ticketModel: typeof Ticket,
    private workflowExecutorService: WorkflowExecutorService,
    private slaManagerService: SLAManagerService,
    // ... other dependencies
  ) {}

  async create(createTicketDto: CreateTicketDto) {
    // Create ticket
    const ticket = await this.ticketModel.create(createTicketDto);

    // Initialize SLA
    const slaPolicy = await this.getSLAPolicyForProject(createTicketDto.projectId);
    if (slaPolicy) {
      await this.slaManagerService.initializeSLA(ticket.id, slaPolicy.id);
    }

    // Execute workflows
    try {
      const executionResult = await this.workflowExecutorService.executeWorkflows(
        createTicketDto.projectId,
        ticket,
        'ticket_created'
      );

      // Log execution
      await this.logExecution(ticket.id, executionResult);
    } catch (error) {
      this.logger.error(`Workflow execution failed: ${error.message}`);
      // Continue - don't fail ticket creation on workflow error
    }

    return ticket;
  }

  // On ticket update
  async update(ticketId: string, updateTicketDto: UpdateTicketDto) {
    const ticket = await this.ticketModel.findByPk(ticketId);
    await ticket.update(updateTicketDto);

    // Execute workflows on update
    const executionResult = await this.workflowExecutorService.executeWorkflows(
      ticket.projectId,
      ticket,
      'ticket_updated'
    );

    return ticket;
  }

  // On ticket resolution
  async resolve(ticketId: string) {
    const ticket = await this.ticketModel.findByPk(ticketId);
    ticket.status = 'resolved';
    await ticket.save();

    // Record resolution in SLA
    await this.slaManagerService.recordResolution(ticketId);

    // Execute workflows on resolution
    const executionResult = await this.workflowExecutorService.executeWorkflows(
      ticket.projectId,
      ticket,
      'ticket_resolved'
    );

    return ticket;
  }
}
```

### 2. SLA Monitoring Job

The job runs automatically every 1 minute via `@Cron`:

```typescript
// SLAMonitoringJob runs automatically
// No manual integration needed - enabled via ScheduleModule in SLAModule
```

Monitors:
- First response SLA thresholds (75%, 90%, 100%)
- Resolution SLA thresholds (75%, 90%, 100%)
- Escalation due dates
- Breach detection

### 3. SLA Gateway (WebSocket)

Enabled in `SLAModule` - no additional setup needed.

Connect clients via Socket.IO:

```typescript
const socket = io('http://localhost:3017/sla', {
  auth: { token: authToken }
});

socket.emit('subscribe:project', { projectId });
socket.emit('subscribe:ticket', { ticketId });
```

Events emitted:
- `slaUpdate` - Percentage/status updates
- `breachAlert` - SLA breached
- `escalationAlert` - Escalation triggered
- `thresholdAlert` - Threshold reached (75%/90%/100%)

## Event-Driven Architecture

### Event Flow

```
Ticket Created/Updated/Resolved
    ↓
WorkflowExecutorService.executeWorkflows()
    ↓
[Trigger] → [Condition] → [Action/Integration/AI]
    ↓
EventEmitter2.emit()
    ↓
Listeners:
  • SLAMonitoringJob (watches for status changes)
  • SLAGateway (broadcasts WebSocket events)
  • Custom listeners (email, notifications, etc.)
```

### Event Types

```typescript
// Automation Events
'automation.workflowExecuted'
'automation.nodeExecuted'
'automation.error'

// SLA Events
'sla.initialized'
'sla.firstResponseRecorded'
'sla.resolutionRecorded'
'sla.paused'
'sla.resumed'
'sla.thresholdAlert'
'sla.breached'
'sla.escalated'

// AI Events
'ai.sentimentAnalyzed'
'ai.categorized'
'ai.keywordsExtracted'
'ai.responseGenerated'
'ai.error'
```

## Database Models

### SLA Models

```typescript
// SLAPolicy - Defines SLA rules
- id: UUID
- projectId: UUID
- name: string
- conditions: JSON
- firstResponseMinutes: number
- resolutionMinutes: number
- escalationThresholdMinutes: number
- businessHours: {
    startTime: "09:00",
    endTime: "17:00",
    timezone: "America/New_York"
  }
- excludeWeekends: boolean
- excludeHolidays: boolean
- isActive: boolean

// SLATracker - Per-ticket SLA tracking
- id: UUID
- ticketId: UUID
- policyId: UUID
- projectId: UUID
- firstResponseDueAt: DateTime
- firstResponseAt: DateTime | null
- firstResponseStatus: 'pending' | 'met' | 'breached'
- resolutionDueAt: DateTime
- resolutionAt: DateTime | null
- resolutionStatus: 'pending' | 'met' | 'breached'
- escalationDueAt: DateTime | null
- escalated: boolean
- isPaused: boolean
- pausedAt: DateTime | null

// SLAAlert - Alert records
- id: UUID
- trackerId: UUID
- ticketId: UUID
- alertType: '75_percent' | '90_percent' | '100_percent' | 'escalation' | 'breached'
- slaType: 'first_response' | 'resolution'
- message: string
- triggeredAt: DateTime
- acknowledged: boolean
```

### Routing Models

```typescript
// ActivatedWorkflow - Project's active workflows
- id: UUID
- projectId: UUID
- adminWorkflowId: UUID
- workflowName: string
- workflowType: 'ticket_routing' | 'sla_management' | 'agent_assist' | 'custom'
- workflowDefinition: JSON (snapshot of nodes/edges)
- isActive: boolean
- version: number
- activatedAt: DateTime
- lastSyncedAt: DateTime
- lastExecutedAt: DateTime | null
- totalExecutions: number
- successfulExecutions: number
- failedExecutions: number

// TicketRoutingLog - Audit trail
- id: UUID
- ticketId: UUID
- workflowId: UUID
- eventType: 'ticket_created' | 'ticket_updated' | 'ticket_resolved'
- executedAt: DateTime
- duration: number
- status: 'success' | 'failed' | 'partial'
- results: JSON
```

## Message Patterns (TCP)

### Automation Patterns

```
tickets-service.automation.available-workflows
tickets-service.automation.activate-workflow
tickets-service.automation.deactivate-workflow
tickets-service.automation.activated-workflows
tickets-service.automation.get-workflow
tickets-service.automation.sync-workflows
tickets-service.automation.execute-workflow
tickets-service.automation.get-stats
```

### SLA Patterns

```
tickets-service.sla.create-policy
tickets-service.sla.get-policies
tickets-service.sla.update-policy
tickets-service.sla.delete-policy
tickets-service.sla.get-sla
tickets-service.sla.pause
tickets-service.sla.resume
tickets-service.sla.get-dashboard
tickets-service.sla.get-breaches
tickets-service.sla.get-at-risk
tickets-service.sla.get-alerts
tickets-service.sla.acknowledge-alert
tickets-service.sla.get-escalations-stats
```

### Agent Assistant Patterns

```
tickets-service.agent-assistant.generate-response
tickets-service.agent-assistant.diagnose-issue
tickets-service.agent-assistant.similar-tickets
tickets-service.agent-assistant.recommend-actions
tickets-service.agent-assistant.chat
```

## Configuration

### Environment Variables

```env
# LLM Configuration
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# Database
SEQUELIZE_HOST=localhost
SEQUELIZE_PORT=5432

# Redis (for Bull)
REDIS_HOST=localhost
REDIS_PORT=6379

# Microservices
TICKET_SERVICE_HOST=localhost
TICKET_SERVICE_PORT=3017

# WebSocket
SOCKET_IO_CORS_ORIGIN=http://localhost:5173

# Timezones
DEFAULT_TIMEZONE=UTC
```

### SLA Configuration Example

```typescript
// Create SLA Policy via API
POST /tickets/sla/policies
{
  "name": "Standard Support SLA",
  "projectId": "proj-123",
  "conditions": {
    "priority": ["high", "critical"],
    "category": ["billing", "technical"]
  },
  "firstResponseMinutes": 120,    // 2 hours
  "resolutionMinutes": 1440,      // 24 hours
  "escalationThresholdMinutes": 1080,  // 18 hours
  "businessHours": {
    "startTime": "09:00",
    "endTime": "17:00",
    "timezone": "America/New_York"
  },
  "excludeWeekends": true,
  "excludeHolidays": true,
  "isActive": true
}
```

## Performance Considerations

### Optimization Strategies

1. **Batch Processing**: SLAMonitoringJob processes all trackers in batches
2. **Event-Driven**: Uses EventEmitter2 for async event handling
3. **Database Indexing**: Create indexes on:
   - `SLATracker.projectId, isActive`
   - `SLATracker.firstResponseStatus`
   - `SLATracker.resolutionStatus`
   - `ActivatedWorkflow.projectId, isActive`

4. **Caching**: Cache active workflows and SLA policies
5. **WebSocket Broadcasting**: Only send updates to relevant rooms

### Database Indexes

```typescript
// In migration files
queryInterface.addIndex('sla_trackers', ['project_id', 'is_active']);
queryInterface.addIndex('sla_trackers', ['first_response_status']);
queryInterface.addIndex('sla_trackers', ['resolution_status']);
queryInterface.addIndex('activated_workflows', ['project_id', 'is_active']);
queryInterface.addIndex('ticket_routing_logs', ['ticket_id', 'created_at']);
```

## Testing

### Unit Tests

```typescript
// Test SLACalculatorService
describe('SLACalculatorService', () => {
  it('should calculate due date with business hours', async () => {
    const dueDate = await service.calculateDueDate(
      new Date('2024-01-08 09:00'), // Monday 9 AM
      120,                          // 2 hours
      {
        startTime: '09:00',
        endTime: '17:00',
        timezone: 'UTC'
      }
    );
    expect(dueDate).toBe(new Date('2024-01-08 11:00')); // Monday 11 AM
  });

  it('should skip weekends', async () => {
    const dueDate = await service.calculateDueDate(
      new Date('2024-01-05 16:00'), // Friday 4 PM
      120,                          // 2 hours
      {
        startTime: '09:00',
        endTime: '17:00',
        timezone: 'UTC'
      },
      true // excludeWeekends
    );
    expect(dueDate).toBe(new Date('2024-01-08 11:00')); // Monday 11 AM
  });
});
```

### Integration Tests

```typescript
// Test workflow execution with ticket creation
describe('WorkflowExecutor', () => {
  it('should execute workflow on ticket creation', async () => {
    const ticket = await service.create({
      title: 'Test',
      projectId: 'proj-123'
    });

    expect(ticket.id).toBeDefined();
    // Workflow should have executed automatically
  });
});
```

## Deployment Checklist

- [ ] All environment variables configured
- [ ] Database migrations applied
- [ ] SLA policies created for projects
- [ ] Workflows synced from admin service
- [ ] Redis connection tested
- [ ] LangChain/OpenAI API key validated
- [ ] WebSocket CORS configured
- [ ] Event listeners registered
- [ ] SLA monitoring job running
- [ ] Logs and monitoring set up
- [ ] Rate limiting configured
- [ ] Backups tested

## Troubleshooting

### SLA Monitoring Not Running

Check if ScheduleModule is imported in SLAModule:

```typescript
@Module({
  imports: [ScheduleModule.forRoot()],
  // ...
})
```

### Workflows Not Executing

1. Verify workflows are activated in project
2. Check event emitter is configured
3. Verify workflow definitions are valid
4. Check logs for execution errors

### WebSocket Connection Issues

1. Verify Socket.IO is running on /sla namespace
2. Check authentication token
3. Verify CORS configuration
4. Check firewall rules

### LangChain API Errors

1. Verify OPENAI_API_KEY is set correctly
2. Check API rate limits
3. Verify model name is correct
4. Monitor token usage

## Next Steps

1. Integrate ticket creation with workflow execution
2. Set up SLA policy templates for common use cases
3. Create SLA breach notification system
4. Implement workflow analytics and reporting
5. Add workflow builder UI to subscriber portal
6. Set up automated escalation handlers
7. Create custom workflows for specific use cases
8. Implement workflow versioning and rollback
