import { Test, TestingModule } from '@nestjs/testing';
import { ClientNotesController } from './client-notes.controller';
import { ClientNotesService } from './client-notes.service';

describe('ClientNotesController', () => {
    let controller: ClientNotesController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [ClientNotesController],
            providers: [ClientNotesService]
        }).compile();

        controller = module.get<ClientNotesController>(ClientNotesController);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });
});
