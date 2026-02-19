import { Test, TestingModule } from '@nestjs/testing';
import { WorkshiftsController } from './workshifts.controller';
import { WorkshiftsService } from './workshifts.service';

describe('WorkshiftsController', () => {
    let workshiftsController: WorkshiftsController;

    beforeEach(async () => {
        const app: TestingModule = await Test.createTestingModule({
            controllers: [WorkshiftsController],
            providers: [WorkshiftsService]
        }).compile();

        workshiftsController =
            app.get<WorkshiftsController>(WorkshiftsController);
    });

    describe('root', () => {
        it('should return "Hello World!"', () => {
            expect(workshiftsController.getHello()).toBe('Hello World!');
        });
    });
});
