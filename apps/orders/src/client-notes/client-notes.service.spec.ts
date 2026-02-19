import { Test, TestingModule } from '@nestjs/testing';
import { ClientNotesService } from './client-notes.service';

describe('ClientNotesService', () => {
    let service: ClientNotesService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [ClientNotesService]
        }).compile();

        service = module.get<ClientNotesService>(ClientNotesService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
