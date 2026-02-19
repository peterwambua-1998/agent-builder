import { Test, TestingModule } from '@nestjs/testing';
import { ClientDocumentsService } from './client-documents.service';

describe('ClientDocumentsService', () => {
    let service: ClientDocumentsService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [ClientDocumentsService]
        }).compile();

        service = module.get<ClientDocumentsService>(ClientDocumentsService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
