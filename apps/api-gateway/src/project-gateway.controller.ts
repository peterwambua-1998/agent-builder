import {
    Body,
    Controller,
    Get,
    Inject,
    Param,
    Post,
    UseGuards
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';
import { UserId } from './decorators/user.decorator';

@Controller('project')
@UseGuards(JwtAuthGuard) // Assuming JwtAuthGuard is defined in your application
export class ProjectGatewayController {
    constructor(
        @Inject('PROJECT_SERVICE') private projectClient: ClientProxy
    ) {}

    // List all projects
    @Get('list')
    listProjects(@UserId() userId: string) {
        console.log(userId);
        return this.projectClient.send('project.list', { userId });
    }

    // Create a new project
    @Post('create')
    createProject(
        @Body() createProjectDto: CreateProjectDto,
        @UserId() userId: string
    ) {
        return this.projectClient.send('project.create', {
            dto: createProjectDto,
            userId
        });
    }

    // Get a project by ID
    @Get(':id')
    getProjectById(@Param('id') id: string, @UserId() userId: string) {
        return this.projectClient.send('project.getById', { id, userId });
    }

    // Update a project by ID
    @Post('update/:id')
    updateProject(
        @Body() updateProjectDto: UpdateProjectDto,
        @Param('id') id: string
    ) {
        console.log(id);

        return this.projectClient.send('project.update', {
            id,
            dto: updateProjectDto
        });
    }

    // Delete a project by ID
    @Post('delete')
    deleteProject(@Body('id') id: string) {
        return this.projectClient.send('project.delete', { id });
    }
}
