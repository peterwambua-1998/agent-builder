import { Test, TestingModule } from '@nestjs/testing';
import { ClientDocumentsController } from './client-documents.controller';
import { ClientDocumentsService } from './client-documents.service';

describe('ClientDocumentsController', () => {
    let controller: ClientDocumentsController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [ClientDocumentsController],
            providers: [ClientDocumentsService]
        }).compile();

        controller = module.get<ClientDocumentsController>(
            ClientDocumentsController
        );
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });
});
