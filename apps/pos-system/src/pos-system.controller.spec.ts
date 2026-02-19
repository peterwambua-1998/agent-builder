import { Test, TestingModule } from '@nestjs/testing';
import { PosSystemController } from './pos-system.controller';
import { PosSystemService } from './pos-system.service';

describe('PosSystemController', () => {
    let posSystemController: PosSystemController;

    beforeEach(async () => {
        const app: TestingModule = await Test.createTestingModule({
            controllers: [PosSystemController],
            providers: [PosSystemService]
        }).compile();

        posSystemController = app.get<PosSystemController>(PosSystemController);
    });

    describe('root', () => {
        it('should return "Hello World!"', () => {
            expect(posSystemController.getHello()).toBe('Hello World!');
        });
    });
});
