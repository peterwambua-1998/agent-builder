import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Project } from './models/project.model';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto';

@Injectable()
export class ProjectService {
    constructor(
        // Inject any necessary dependencies here, such as a database service or repository
        @InjectModel(Project)
        private projectModel: typeof Project
    ) {}

    async listProjects(userId: string) {
        try {
            const projects = await this.projectModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });
            return projects;
        } catch (error) {
            console.error('Error listing projects:', error.message);
            throw error; // Re-throw the error to be handled by the caller
        }
    }

    async createProject(dto: CreateProjectDto, userId: string) {
        try {
            // Logic to create a new project
            const newProject = {
                ...dto,
                userId // Associate the project with the user
            };
            return await this.projectModel.create(newProject);
        } catch (error) {
            console.error('Error creating project:', error.message);
            throw error; // Re-throw the error to be handled by the caller
        }
    }

    async getProjectById(id: string, userId: string) {
        try {
            // Logic to find a project by ID
            const project = await this.projectModel.findOne({
                where: { id, userId }
            });
            if (!project) {
                throw new Error('Project not found');
            }
            return project;
        } catch (error) {
            console.error('Error getting project by ID:', error.message);
            throw error; // Re-throw the error to be handled by the caller
        }
    }

    async updateProject(id: string, dto: UpdateProjectDto) {
        try {
            // Logic to find the project by ID and update it
            const project = await this.projectModel.findByPk(id);
            if (!project) {
                throw new Error('Project not found');
            }
            project.set(dto); // Update the project with the new data
            await project.save(); // Save the updated project
            return project;
        } catch (error) {
            console.log('Error updating project:', error.message);
            throw error; // Re-throw the error to be handled by the caller
        }
    }

    async deleteProject(id: string) {
        try {
            // Logic to find the project by ID and delete it
            const project = await this.projectModel.findByPk(id);
            if (!project) {
                throw new Error('Project not found');
            }
            await project.destroy(); // Delete the project
            return { deleted: true };
        } catch (error) {
            console.error('Error deleting project:', error.message);
            throw error; // Re-throw the error to be handled by the caller
        }
    }

    async getProjectDetails(id: string) {
        try {
            const project = await this.projectModel.findByPk(id);
            if (!project) {
                throw new Error('Project not found');
            }
            return project;
        } catch (error) {
            console.error('Error getting project details:', error.message);
            throw error; // Re-throw the error to be handled by the caller
        }
    }
}
