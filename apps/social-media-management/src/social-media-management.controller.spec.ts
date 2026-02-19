import { Test, TestingModule } from '@nestjs/testing';
import { SocialMediaManagementController } from './social-media-management.controller';
import { SocialMediaManagementService } from './social-media-management.service';

describe('SocialMediaManagementController', () => {
    let socialMediaManagementController: SocialMediaManagementController;

    beforeEach(async () => {
        const app: TestingModule = await Test.createTestingModule({
            controllers: [SocialMediaManagementController],
            providers: [SocialMediaManagementService]
        }).compile();

        socialMediaManagementController =
            app.get<SocialMediaManagementController>(
                SocialMediaManagementController
            );
    });

    describe('root', () => {
        it('should return "Hello World!"', () => {
            expect(socialMediaManagementController.getHello()).toBe(
                'Hello World!'
            );
        });
    });
});
