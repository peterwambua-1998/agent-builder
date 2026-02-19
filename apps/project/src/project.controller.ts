import { Controller, Get } from '@nestjs/common';
import { ProjectService } from './project.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateProjectDto } from './dto/project.dto';

@Controller()
export class ProjectController {
    constructor(private readonly projectService: ProjectService) {}

    @MessagePattern('project.list')
    listProjects(@Payload() payload: { userId: string }) {
        // catch any errors that might occur during the listing of projects
        if (!payload || !payload.userId) {
            throw new Error('User ID is required to list projects');
        }
        try {
            // Call the service method to list projects
            return this.projectService.listProjects(payload.userId);
        } catch (error) {
            console.error('Error listing projects:', error.message);
            throw error; // Re-throw the error to be handled by the caller
        }
    }

    @MessagePattern('project.create')
    createProject(@Payload() data: { dto: CreateProjectDto; userId: string }) {
        return this.projectService.createProject(data.dto, data.userId);
    }
    @MessagePattern('project.getById')
    getProjectById(@Payload() data: { id: string; userId: string }) {
        return this.projectService.getProjectById(data.id, data.userId);
    }
    @MessagePattern('project.update')
    updateProject(@Payload() data: { id: string; dto: any }) {
        return this.projectService.updateProject(data.id, data.dto);
    }
    @MessagePattern('project.delete')
    deleteProject(@Payload() data: { id: string }) {
        return this.projectService.deleteProject(data.id);
    }

    @MessagePattern('getProject.details')
    getProjectDetails(@Payload() data: { id: string }) {
        return this.projectService.getProjectDetails(data.id);
    }
}
