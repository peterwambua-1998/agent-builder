import {
    Injectable,
    CanActivate,
    ExecutionContext,
    Inject,
    UnauthorizedException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class DriveAuthGuard implements CanActivate {
    constructor(
        @Inject('KNOWLEDGE_BASE_SERVICE')
        private knowledgeBaseClient: ClientProxy
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const userId = request.user?.id;
        const projectId = request.params.projectId;

        if (!userId) {
            throw new UnauthorizedException('User not authenticated');
        }

        if (!projectId) {
            throw new UnauthorizedException('Project ID is required');
        }

        try {
            // Get valid tokens from knowledge base service (handles refresh automatically)
            const tokens = await firstValueFrom(
                this.knowledgeBaseClient.send(
                    'knowledgeBase.drive.getTokenOrRefresh',
                    {
                        userId,
                        projectId
                    }
                )
            );

            if (!tokens) {
                throw new UnauthorizedException(
                    'Google Drive not authorized for this project'
                );
            }

            // Attach tokens to request for use in controllers
            request.tokens = tokens;

            return true;
        } catch (error) {
            console.error('Drive auth guard error:', error);
            throw new UnauthorizedException(
                'Failed to validate Google Drive authorization'
            );
        }
    }
}
