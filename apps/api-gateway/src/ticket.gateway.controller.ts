import {
    Body,
    Controller,
    Delete,
    Get,
    Inject,
    Param,
    Patch,
    Post,
    Put,
    Query,
    UploadedFile,
    UploadedFiles,
    UseInterceptors
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { CreateTicketDto } from 'apps/ticket/src/tickets/dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { CreateStatusDto } from './dto/create-status.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

import { CreateChannelDto } from 'apps/ticket/src/channel/dto/create-channel.dto';
import { UpdateChannelDto } from 'apps/ticket/src/channel/dto/update-channel.dto';
import { CreateTicketConfigDto } from 'apps/ticket/src/ticket-config/dto/create-ticket-config.dto';
import { UpdateTicketConfigDto } from 'apps/ticket/src/ticket-config/dto/update-ticket-config.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { GetTicketAssistanceDto } from 'apps/ticket/src/ai/dto/get-ticket-assistance.dto';

@Controller('tickets')
export class TicketsServiceController {
    constructor(
        @Inject('TICKET_SERVICE') private readonly ticketsClient: ClientProxy
    ) { }

    @Post('ai/assistance/:ticketId')
    getTicketAssistance(
        @Param('ticketId') ticketId: string,
        @Body() getTicketAssistanceDto: any
    ) {
        if (ticketId !== getTicketAssistanceDto.ticket.id) {
            throw new Error(
                'Ticket ID in URL does not match ticket ID in payload.'
            );
        }
        return this.ticketsClient.send(
            'tickets-service.ai.getAssistance',
            getTicketAssistanceDto
        );
    }

    @Post('/create')
    @UseInterceptors(
        FilesInterceptor('attachments', 10, {
            storage: diskStorage({
                destination: './uploads/tickets',
                filename: (req, file, callback) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const filename = `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`;
                    callback(null, filename);
                }
            }),
            limits: {
                fileSize: 5 * 1024 * 1024 // 5MB limit
            }
        })
    )
    createTicket(
        @Body() createTicketDto: CreateTicketDto,
        @UploadedFiles() files
    ) {
        // Only add attachments if files were uploaded
        if (files && files.length > 0) {
            const attachments = files.map(
                (file) => `/uploads/tickets/${file.filename}`
            );
            createTicketDto = { ...createTicketDto, attachments };
        }

        //console.log(createTicketDto, 'creating .............');
        return this.ticketsClient.send(
            'tickets-service.tickets.create',
            createTicketDto
        );
    }

    @Get('/all')
    getAllTickets(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('project_id') project_id: number
    ) {
        return this.ticketsClient.send('tickets-service.tickets.findAll', {
            page,
            limit,
            project_id
        });
    }

    @Get('/byId/:id')
    getTicketById(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.tickets.findOne', id);
    }

    // Example controller call
    @Get('agentTickets/:agentId')
    async getAgentTickets(
        @Param('agentId') agentId: string,
        @Query('page') page = 1,
        @Query('limit') limit = 10
    ) {
        return this.ticketsClient.send('tickets-service.tickets.findByAgent', {
            agentId,
            page,
            limit
        });
    }

    @Get('/byTrackingNumber/')
    getTicketByTrackingNumber(
        @Query('ticketNumber') ticketNumber: string,
        @Query('identifier') identifier: string
    ) {
        console.log(
            'Fetching ticket with number:',
            ticketNumber,
            'and identifier:',
            identifier
        );
        return this.ticketsClient.send(
            'tickets-service.tickets.findbyTicketnumber',
            { ticketNumber, identifier }
        );
    }

    @Get('/byRequesterPhone/')
    getTicketByRequesterPhone(
        @Query('requesterPhone') requesterPhone: string,
        @Query('project_id') project_id: string,
        @Query('page') page: number,
        @Query('limit') limit: number
    ) {
        return this.ticketsClient.send(
            'tickets-service.tickets.findbyRequesterphone',
            { requesterPhone, project_id, page, limit }
        );
    }

    @Get('agents-assigned-to-user/')
    getAgentsAssignedToUser(
        @Query('userId') userId: string,
        @Query('currentTicketId') currentTicketId: string,
        @Query('page') page: number,
        @Query('limit') limit: number
    ) {
        return this.ticketsClient.send(
            'tickets-service.tickets.getAgentsAssignedToUser',
            { userId, currentTicketId, page, limit }
        );
    }

    @Get('agents-assigned-to-category/')
    getAgentsAssignedToCategory(
        @Query('categoryId') categoryId: string,
        @Query('currentTicketId') currentTicketId: string,
        @Query('page') page: number,
        @Query('limit') limit: number
    ) {
        return this.ticketsClient.send(
            'tickets-service.tickets.getTicketAssignedToCategory',
            { categoryId, currentTicketId, page, limit }
        );
    }

    @Patch('/update/:id')
    @UseInterceptors(
        FilesInterceptor('attachments', 2, {
            storage: diskStorage({
                destination: './uploads/tickets',
                filename: (req, file, callback) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const filename = `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`;
                    callback(null, filename);
                }
            }),
            limits: {
                fileSize: 5 * 1024 * 1024 // 5MB limit
            }
        })
    )
    ticketUpdate(
        @Param('id') id: string,
        @Body() updateTicketDto: UpdateTicketDto,
        @UploadedFiles() files
    ) {
        // Add new attachments if files were uploaded
        if (files && files.length > 0) {
            const newAttachments = files.map(
                (file) => `/uploads/tickets/${file.filename}`
            );
            updateTicketDto = {
                ...updateTicketDto,
                attachments: newAttachments
            };
        }
        console.log('updateTicketDto', updateTicketDto);

        return this.ticketsClient.send('tickets-service.tickets.update', {
            id,
            updateTicketDto
        });
    }

    @Delete('/delete/:id')
    deleteTicket(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.tickets.remove', id);
    }

    // statuses
    @Post('/create/status')
    createStatus(@Body() createStatusDto: CreateStatusDto) {
        return this.ticketsClient.send(
            'tickets-service.statuses.create',
            createStatusDto
        );
    }

    @Get('/statuses')
    getAllStatuses() {
        return this.ticketsClient.send('tickets-service.statuses.findAll', {});
    }

    @Get('/statuses/:id')
    getStatusById(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.statuses.findOne', id);
    }

    @Patch('/update/status/')
    statusUpdate(
        @Query('id') id: string,
        @Body() updateStatusDto: UpdateStatusDto
    ) {
        return this.ticketsClient.send('tickets-service.statuses.update', {
            id,
            updateStatusDto
        });
    }

    @Delete('/delete/status/:id')
    deleteStatus(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.statuses.remove', id);
    }

    // priorities
    @Post('/create/priority')
    createPriority(
        @Body()
        createPriorityDto: {
            name: string;
            color: string;
            description: string;
            sla_hours: string;
            enabled: boolean;
        }
    ) {
        console.log('createPriorityDto', createPriorityDto);
        return this.ticketsClient.send(
            'tickets-service.priorities.create',
            createPriorityDto
        );
    }

    @Get('ticket-load-per-agent/')
    agentLoad(@Query('agentId') agentId: string) {
        return this.ticketsClient.send(
            'tickets-service.ticketsLoad.perAgent',
            agentId
        );
    }






    @Get('/stream-agent')
    streamAgent(@Query('prompt') prompt: string,
        @Query('userId') userId: string,) {
        // Remember: send is NOT streaming, it returns an observable.
        return this.ticketsClient.send(
            'tickets-service.tickets.streamAgent',
            { userPrompt: prompt, userId },
        );
    }



    @Get('/priorities')
    getAllPriorities() {
        return this.ticketsClient.send(
            'tickets-service.priorities.findAll',
            {}
        );
    }

    @Get('/priorities/:id')
    getPriorityById(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.priorities.findOne',
            id
        );
    }

    @Delete('/delete/priority/:id')
    deletePriority(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.priorities.remove', id);
    }

    // channels
    @Post('/create/channels')
    createChannel(@Body() createChannelDto: CreateChannelDto) {
        console.log('createChannelDto', createChannelDto);
        return this.ticketsClient.send(
            'tickets-service.channels.create',
            createChannelDto
        );
    }

    @Get('/channels')
    getAllChannels() {
        return this.ticketsClient.send('tickets-service.channels.findAll', {});
    }

    @Get('/channel')
    getSpecificChannel(@Query('name') name?: string) {
        return this.ticketsClient.send('tickets-service.channels.findAll', {
            name
        });
    }

    @Get('/channels/:id')
    getChannelById(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.channels.findOne', id);
    }

    @Patch('/update/channels/:id')
    channelUpdate(
        @Param('id') id: string,
        @Body() updateChannelDto: UpdateChannelDto
    ) {
        return this.ticketsClient.send('tickets-service.channels.update', {
            id,
            updateChannelDto
        });
    }

    @Delete('/delete/channels/:id')
    deleteChannel(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.channels.remove', id);
    }

    @Get('/channelByName')
    getChannelByName(@Query('name') name: string) {
        return this.ticketsClient.send(
            'tickets-service.channels.getChannelByName',
            name
        );
    }

    // ticket-configs
    @Post('/ticket-configs')
    @UseInterceptors(
        FileInterceptor('logo', {
            storage: diskStorage({
                destination: './uploads/ticket/logos',
                filename: (req, file, cb) => {
                    const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
                    cb(null, uniqueName);
                }
            })
        })
    )
    async createTicketConfig(
        @UploadedFile() file: Express.Multer.File,
        @Body() createTicketConfigDto: CreateTicketConfigDto
    ) {
        // Only store relative file path (no base URL)
        const logoPath = file ? `uploads/ticket/logos/${file.filename}` : null;

        const payload = {
            ...createTicketConfigDto,
            logo: logoPath
        };

        return this.ticketsClient.send(
            'tickets-service.ticket-configs.create',
            payload
        );
    }

    @Get('/ticket-configs')
    getAllTicketConfigs() {
        return this.ticketsClient.send(
            'tickets-service.ticket-configs.findAll',
            {}
        );
    }

    @Get('/user-ticket-config')
    getSpecificTicketConfig(
        @Query('userId') userId?: string,
        @Query('project_id') project_id?: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-configs.findAll',
            { user_id: userId, project_id }
        );
    }

    @Get('/ticket-configs/:id')
    getTicketConfigById(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-configs.findOne',
            id
        );
    }

    //tickets-service.ticket-configs.findbyDomain
    @Get('/ticket-configs-by-domain/')
    getTicketConfigByDomain(
        @Query('domain') domain: string,
        @Query('project_id') project_id: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-configs.findbyDomain',
            { domain, project_id }
        );
    }

    @Get('/invoke-agent')
    invokeAgent(
        @Query('userId') userId: string,
        @Query('prompt') prompt: string,
        @Query('project_id') project_id: string,
        @Query('analyze') analyze?: boolean
    ) {
        return this.ticketsClient.send(
            'tickets-service.tickets.invokeAgent',
            { userPrompt: prompt, userId, project_id, analyze },
        );
    }





    //tickets-service.ticket-response.conversation
    @Get('/conversation-agent')
    conversationWithAgent(
        @Query('prompt') prompt: string,
        @Query('userId') userId: string,
        @Query('project_id') project_id: string,
        @Query('sessionId') sessionId: string,
    ) {
        console.log(
            'Gateway - conversationWithAgent',
            { sessionId, userId, project_id }
        );

        return this.ticketsClient.send(
            'tickets-service.tickets.chatwithAgent',
            {
                userPrompt: prompt,
                sessionId,
                userId,
                project_id, // ✅ ADD THIS
            },
        );
    }


    // TICKET PROMPTS
    @Post('prompt/create')
    createPrompt(@Body() dto: any) {
        return this.ticketsClient.send(
            'ticket_prompt.create',
            dto,
        );
    }

    // ---------------- READ ----------------

    @Get('prompt/find-all')
    findAllPrompts() {
        return this.ticketsClient.send(
            'ticket_prompt.find_all',
            {},
        );
    }

    @Get('prompt/find-one')
    findOneById(
        @Query('id') id: string,
    ) {
        return this.ticketsClient.send(
            'ticket_prompt.find_one',
            { id },
        );
    }

    /**
     * Find or create prompt by project
     * Falls back to global prompt
     */
    @Get('prompt/find')
    findByProjectID(
        @Query('projectId') projectId: string,
        @Query('user_id') user_id?: string,
    ) {
        return this.ticketsClient.send(
            'ticket_prompt.find_by_project',
            {
                projectId,
                user_id,
            },
        );
    }

    // ---------------- UPDATE ----------------

    @Patch('prompt/update')
    updatePrompt(
        @Query('id') id: string,
        @Body() dto: any,
    ) {
        return this.ticketsClient.send(
            'ticket_prompt.update',
            {
                id,
                data: dto,
            },
        );
    }

    // ---------------- DELETE ----------------

    @Delete('prompt/delete')
    removePrompt(
        @Query('id') id: string,
    ) {
        return this.ticketsClient.send(
            'ticket_prompt.delete',
            { id },
        );
    }


    @Patch('/ticket-configs/:id')
    @UseInterceptors(
        FileInterceptor('logo', {
            storage: diskStorage({
                destination: './uploads/ticket/logos',
                filename: (req, file, cb) => {
                    const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
                    cb(null, uniqueName);
                }
            })
        })
    )
    async ticketConfigUpdate(
        @Param('id') id: string,
        @UploadedFile() file: Express.Multer.File,
        @Body() updateTicketConfigDto: UpdateTicketConfigDto
    ) {
        // If a new file is uploaded, use its path
        // Otherwise, keep the existing logo path provided in the DTO
        const logoPath = file
            ? `uploads/ticket/logos/${file.filename}`
            : updateTicketConfigDto.logo;

        const payload = {
            id,
            updateTicketConfigDto: {
                ...updateTicketConfigDto,
                logo: logoPath
            }
        };

        return this.ticketsClient.send(
            'tickets-service.ticket-configs.update',
            payload
        );
    }

    @Delete('/ticket-configs/:id')
    deleteTicketConfig(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-configs.remove',
            id
        );
    }

    // categories
    @Post('/create/categories')
    createCategory(
        @Body()
        createCategoryDto: {
            name: string;
            description: string;
            parent_category: string;
            enabled: boolean;
        }
    ) {
        console.log('createCategoryDto', createCategoryDto);
        return this.ticketsClient.send(
            'tickets-service.categories.create',
            createCategoryDto
        );
    }

    @Get('/categories')
    getAllCategories() {
        return this.ticketsClient.send(
            'tickets-service.categories.findAll',
            {}
        );
    }

    @Get('/category')
    getSpecificCategory(@Query('name') name?: string) {
        return this.ticketsClient.send('tickets-service.categories.findAll', {
            name
        });
    }

    @Get('/categories/:id')
    getCategoryById(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.categories.findOne',
            id
        );
    }

    @Patch('/categories/:id')
    categoryUpdate(
        @Param('id') id: string,
        @Body() updateChannelDto: UpdateChannelDto
    ) {
        return this.ticketsClient.send('tickets-service.categories.update', {
            id,
            updateChannelDto
        });
    }

    @Delete('/categories/:id')
    deleteCategory(@Param('id') id: string) {
        return this.ticketsClient.send('tickets-service.categories.remove', id);
    }

    @Get('/parent-catergories')
    getParentCategories() {
        return this.ticketsClient.send(
            'tickets-service.categories.getParentCategories',
            {}
        );
    }

    // ============ TICKET FEEDBACK ENDPOINTS ============


    @Post('/feedback')
    @UseInterceptors(
        FilesInterceptor('attachments', 5, {
            storage: diskStorage({
                destination: './uploads/ticket-feedback',
                filename: (_req, file, cb) => {
                    const uniqueName =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    cb(null, `${uniqueName}${extname(file.originalname)}`);
                },
            }),
        }),
    )
    createTicketFeedback(
        @UploadedFiles() files: Express.Multer.File[],
        @Body()
        createFeedbackDto: {
            ticket_id: string;
            satisfaction_rating: number;
            feedback_text?: string;
            feedback_type?: string;
            customer_email?: string;
            customer_name?: string;
        },
    ) {
        // Extract only file paths
        const attachmentPaths = files?.map(
            (file) => file.path,
        );

        const payload = {
            ...createFeedbackDto,
            attachments: attachmentPaths,
        };

        console.log('Creating ticket feedback:', payload);

        return this.ticketsClient.send(
            'tickets-service.ticket-feedback.create',
            payload,
        );
    }


    @Get('/feedback')
    getAllFeedback(
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Query('satisfaction_rating') rating?: number,
        @Query('feedback_type') type?: string
    ) {
        const filters = {};
        if (rating) filters['satisfaction_rating'] = rating;
        if (type) filters['feedback_type'] = type;

        return this.ticketsClient.send(
            'tickets-service.ticket-feedback.findAll',
            {
                page: page || 1,
                limit: limit || 10,
                filters
            }
        );
    }

    @Get('/feedback/ticket/:ticketId')
    getFeedbackByTicket(@Param('ticketId') ticketId: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-feedback.findByTicket',
            ticketId
        );
    }

    @Get('/feedback/:id')
    getFeedbackById(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-feedback.findOne',
            id
        );
    }

    @Patch('/feedback/:id/visibility')
    updateFeedbackVisibility(
        @Param('id') id: string,
        @Body() data: { isPublic: boolean }
    ) {
        return this.ticketsClient.send(
            'tickets-service.ticket-feedback.updateVisibility',
            {
                id,
                isPublic: data.isPublic
            }
        );
    }

    @Delete('/feedback/:id')
    deleteFeedback(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-feedback.remove',
            id
        );
    }

    @Get('/feedback/statistics/summary')
    getFeedbackStatistics() {
        return this.ticketsClient.send(
            'tickets-service.ticket-feedback.statistics',
            {}
        );
    }

    // ============ TICKET RESPONSE ENDPOINTS ============
    @Post('/responses')
    @UseInterceptors(
        FilesInterceptor('attachments', 10, {
            // max 5 files
            storage: diskStorage({
                destination: './uploads', // save files here
                filename: (req, file, cb) => {
                    const uniqueSuffix =
                        Date.now() + '-' + Math.round(Math.random() * 1e9);
                    cb(null, uniqueSuffix + extname(file.originalname));
                }
            })
        })
    )
    createTicketResponse(
        @Body()
        createResponseDto: {
            ticket_id: string; // UUID v4
            agent_id: string; // UUID v4
            response_text: string;
            response_type:
            | 'internal_note'
            | 'customer_response'
            | 'status_update'
            | 'assignment_note'
            | 'escalation_note'
            | 'resolution_note';
            is_public?: boolean;
            response_date?: string; // ISO date string
            attachments?: string[]; // array of file paths
            parent_response_id?: string; // UUID v4
            requires_customer_action?: boolean;
            customer_response_due?: string; // ISO date string
            metadata?: object;
            is_read_by_customer?: boolean;
            read_by_customer_at?: string; // ISO date string
        },
        @UploadedFiles() files: Express.Multer.File[]
    ) {
        // Map uploaded files to paths
        const attachments = files?.map((file) => file.path) || [];

        // Merge attachments into DTO
        const payload = { ...createResponseDto, attachments };

        console.log('Creating ticket response with files:', payload);

        // send to microservice
        return this.ticketsClient.send(
            'tickets-service.ticket-response.create',
            payload
        );
    }

    //'tickets-service.tickets.findByAgentTicketSummary'
    @Get('/agentStatusSummary/:agentId')
    getTicketStatusSummary(@Param('agentId') agentId: string) {
        return this.ticketsClient.send(
            'tickets-service.tickets.findByAgentTicketSummary',
            { agentId }
        );
    }

    //tickets-service.tickets.dueDateSummary
    @Get('dueDateSummary')
    async getTicketSummary(@Query('agentId') agentId?: string) {
        return this.ticketsClient.send(
            'tickets-service.tickets.dueDateSummary',
            { agentId }
        );
    }

    @Get('/responses')
    getAllResponses(
        @Query('page') page?: number,
        @Query('limit') limit?: number,
        @Query('response_type') responseType?: string,
        @Query('agent_id') agentId?: string,
        @Query('is_public') isPublic?: boolean
    ) {
        const filters = {};
        if (responseType) filters['response_type'] = responseType;
        if (agentId) filters['agent_id'] = agentId;
        if (isPublic !== undefined) filters['is_public'] = isPublic;

        return this.ticketsClient.send(
            'tickets-service.ticket-response.findAll',
            {
                page: page || 1,
                limit: limit || 10,
                filters
            }
        );
    }

    @Get('/responses/ticket/:ticketId')
    getResponsesByTicket(
        @Param('ticketId') ticketId: string,
        @Query('includeInternal') includeInternal?: boolean
    ) {
        return this.ticketsClient.send(
            'tickets-service.ticket-response.findByTicket',
            {
                ticketId,
                includeInternal: includeInternal
            }
        );
    }

    @Get('/responses/conversation/:ticketId')
    getTicketConversation(
        @Param('ticketId') ticketId: string,
        @Query('includeInternal') includeInternal?: boolean
    ) {
        return this.ticketsClient.send(
            'tickets-service.ticket-response.conversation',
            {
                ticketId,
                includeInternal: includeInternal
            }
        );
    }

    @Get('/responses/timeline/:ticketId')
    getTicketTimeline(
        @Param('ticketId') ticketId: string,
        @Query('includeInternal') includeInternal?: boolean
    ) {
        return this.ticketsClient.send(
            'tickets-service.ticket-response.timeline',
            {
                ticketId,
                includeInternal: includeInternal
            }
        );
    }

    @Get('/responses/:id')
    getResponseById(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-response.findOne',
            id
        );
    }

    @Patch('/responses/mark-as-read')
    markResponseAsRead(@Query('id') id: string) {
        console.log('Marking response as read:', id);
        return this.ticketsClient.send(
            'tickets-service.ticket-response.markAsRead',
            {
                id
            }
        );
    }

    @Patch('/responses/:id/visibility')
    updateResponseVisibility(
        @Param('id') id: string,
        @Body() data: { isPublic: boolean }
    ) {
        return this.ticketsClient.send(
            'tickets-service.ticket-response.updateVisibility',
            {
                id,
                isPublic: data.isPublic
            }
        );
    }

    @Delete('/responses/:id')
    deleteResponse(@Param('id') id: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-response.remove',
            id
        );
    }

    @Get('/responses/statistics/summary')
    getResponseStatistics(@Query('ticketId') ticketId?: string) {
        return this.ticketsClient.send(
            'tickets-service.ticket-response.statistics',
            {
                ticketId
            }
        );
    }

    //agent notes
    @Post('notes')
    createNote(
        @Body() body: { ticketId: string; agentId: string; note: string }
    ) {
        return this.ticketsClient.send(
            'tickets-service.agent-notes.create',
            body
        );
    }

    @Get('notes/:ticketId')
    findNotesByTicket(@Param('ticketId') ticketId: string) {
        return this.ticketsClient.send(
            'tickets-service.agent-notes.findByTicket',
            { ticketId }
        );
    }

    @Patch(':noteId')
    updateNote(
        @Param('noteId') noteId: string,
        @Body() body: { note: string; agentId: string }
    ) {
        return this.ticketsClient.send('tickets-service.agent-notes.update', {
            noteId,
            note: body.note,
            agentId: body.agentId
        });
    }

    @Delete(':noteId')
    deleteNote(
        @Param('noteId') noteId: string,
        @Body() body: { agentId: string }
    ) {
        const { agentId } = body;
        return this.ticketsClient.send('tickets-service.agent-notes.delete', {
            noteId,
            agentId
        });
    }

    // 🟣 Optional: Get all notes (paginated)
    @Get('allNotes')
    findAll(
        @Query('page') pageStr?: string,
        @Query('limit') limitStr?: string,
        @Query() filters?: { ticketId?: string; agentId?: string }
    ) {
        const page = pageStr ? parseInt(pageStr, 10) : 1;
        const limit = limitStr ? parseInt(limitStr, 10) : 10;

        return this.ticketsClient.send('tickets-service.agent-notes.findAll', {
            page,
            limit,
            filters
        });
    }

    // ============ AUTOMATION WORKFLOW ENDPOINTS ============
    @Get('automation/available-workflows')
    getAvailableWorkflows() {
        return this.ticketsClient.send(
            'tickets-service.automation.getAvailableWorkflows',
            {}
        );
    }

    @Post('automation/activate-workflow')
    activateWorkflow(
        @Body()
        payload: {
            adminWorkflowId: string;
            projectId: string;
            knowledgebases: Array<{
                adminKnowledgebaseId: string;
                name: string;
            }>;
            configuration?: any;
        }
    ) {
        return this.ticketsClient.send(
            'tickets-service.automation.activateWorkflow',
            payload
        );
    }

    @Get('automation/activated-workflows')
    getActivatedWorkflows(
        @Query('projectId') projectId: string,
        @Query('active') active?: string
    ) {
        return this.ticketsClient.send(
            'tickets-service.automation.getActivatedWorkflows',
            { projectId, active }
        );
    }

    @Get('automation/activated-workflows/:id/view')
    viewWorkflow(@Param('id') workflowId: string) {
        return this.ticketsClient.send(
            'tickets-service.automation.viewWorkflow',
            { workflowId }
        );
    }

    @Put('automation/activated-workflows/:id/toggle')
    toggleWorkflowStatus(@Param('id') workflowId: string) {
        return this.ticketsClient.send(
            'tickets-service.automation.toggleWorkflowStatus',
            { workflowId }
        );
    }

    @Put('automation/activated-workflows/:id/deactivate')
    deactivateWorkflow(@Param('id') workflowId: string) {
        return this.ticketsClient.send(
            'tickets-service.automation.deactivateWorkflow',
            { workflowId }
        );
    }

    @Post('automation/sync-workflows')
    syncWorkflows() {
        return this.ticketsClient.send(
            'tickets-service.automation.syncWorkflows',
            {}
        );
    }

    @Get('automation/execution-stats')
    getExecutionStats() {
        return this.ticketsClient.send(
            'tickets-service.automation.getExecutionStats',
            {}
        );
    }

    @Post('automation/execute-workflow')
    executeWorkflow(
        @Body()
        payload: {
            workflowId: string;
            ticketId: string;
            eventType: string;
        }
    ) {
        return this.ticketsClient.send(
            'tickets-service.automation.executeWorkflow',
            payload
        );
    }

    // ============ SLA MANAGEMENT ENDPOINTS ============
    @Post('sla/policies')
    createSLAPolicy(@Body() createSLAPolicyDto: any) {
        return this.ticketsClient.send(
            'tickets-service.sla.createPolicy',
            createSLAPolicyDto
        );
    }

    @Get('sla/policies')
    getSLAPolicies(@Query('active') active?: string) {
        return this.ticketsClient.send('tickets-service.sla.getPolicies', {
            active
        });
    }

    @Get('sla/policies/:id')
    getSLAPolicy(@Param('id') policyId: string) {
        return this.ticketsClient.send('tickets-service.sla.getPolicy', {
            policyId
        });
    }

    @Put('sla/policies/:id')
    updateSLAPolicy(
        @Param('id') policyId: string,
        @Body() updateSLAPolicyDto: any
    ) {
        return this.ticketsClient.send('tickets-service.sla.updatePolicy', {
            policyId,
            updateSLAPolicyDto
        });
    }

    @Delete('sla/policies/:id')
    deleteSLAPolicy(@Param('id') policyId: string) {
        return this.ticketsClient.send('tickets-service.sla.deletePolicy', {
            policyId
        });
    }

    @Get('/:ticketId/sla')
    getTicketSLA(@Param('ticketId') ticketId: string) {
        return this.ticketsClient.send('tickets-service.sla.getTicketSLA', {
            ticketId
        });
    }

    @Post('/:ticketId/sla/pause')
    pauseSLA(
        @Param('ticketId') ticketId: string,
        @Body() payload: { reason?: string }
    ) {
        return this.ticketsClient.send('tickets-service.sla.pauseSLA', {
            ticketId,
            reason: payload.reason
        });
    }

    @Post('/:ticketId/sla/resume')
    resumeSLA(@Param('ticketId') ticketId: string) {
        return this.ticketsClient.send('tickets-service.sla.resumeSLA', {
            ticketId
        });
    }

    @Get('sla/dashboard')
    getSLADashboard() {
        return this.ticketsClient.send('tickets-service.sla.getDashboard', {});
    }

    @Get('sla/breaches')
    getSLABreaches() {
        return this.ticketsClient.send('tickets-service.sla.getBreaches', {});
    }

    @Get('sla/at-risk')
    getAtRiskTickets() {
        return this.ticketsClient.send(
            'tickets-service.sla.getAtRiskTickets',
            {}
        );
    }

    @Get('/:ticketId/sla/alerts')
    getTicketSLAAlerts(@Param('ticketId') ticketId: string) {
        return this.ticketsClient.send('tickets-service.sla.getTicketAlerts', {
            ticketId
        });
    }

    @Post('sla/alerts/:alertId/acknowledge')
    acknowledgeSLAAlert(
        @Param('alertId') alertId: string,
        @Body() payload: { acknowledgedBy: string }
    ) {
        return this.ticketsClient.send('tickets-service.sla.acknowledgeAlert', {
            alertId,
            acknowledgedBy: payload.acknowledgedBy
        });
    }

    @Get('sla/escalations/stats')
    getEscalationStats() {
        return this.ticketsClient.send(
            'tickets-service.sla.getEscalationStats',
            {}
        );
    }

    // ===== Agent Assistant Endpoints =====
    @Post('agent-assistant/generate-response')
    generateResponse(@Body() payload: { ticketId: string; context?: string }) {
        return this.ticketsClient.send(
            'tickets-service.agent-assistant.generate-response',
            payload
        );
    }

    @Post('agent-assistant/diagnose-issue')
    diagnoseIssue(@Body() payload: { ticketId: string }) {
        return this.ticketsClient.send(
            'tickets-service.agent-assistant.diagnose-issue',
            payload
        );
    }

    @Post('agent-assistant/similar-tickets')
    findSimilarTickets(@Body() payload: { ticketId: string; userId: string, limit?: number }) {
        console.log('payload', payload)
        return this.ticketsClient.send(
            'tickets-service.agent-assistant.similar-tickets',
            payload
        );
    }

    @Post('agent-assistant/recommend-actions')
    recommendActions(@Body() payload: { ticketId: string; agentId: string }) {
        return this.ticketsClient.send(
            'tickets-service.agent-assistant.recommend-actions',
            payload
        );
    }

    @Post('agent-assistant/chat')
    chat(@Body() payload: { ticketId: string; message: string }) {
        return this.ticketsClient.send(
            'tickets-service.agent-assistant.chat',
            payload
        );
    }
}
