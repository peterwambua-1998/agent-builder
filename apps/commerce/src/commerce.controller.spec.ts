import { Test, TestingModule } from '@nestjs/testing';
import { CommerceController } from './commerce.controller';
import { CommerceService } from './commerce.service';

describe('CommerceController', () => {
    let commerceController: CommerceController;

    beforeEach(async () => {
        const app: TestingModule = await Test.createTestingModule({
            controllers: [CommerceController],
            providers: [CommerceService]
        }).compile();

        commerceController = app.get<CommerceController>(CommerceController);
    });

    describe('root', () => {
        it('should return "Hello World!"', () => {
            expect(commerceController.getHello()).toBe('Hello World!');
        });
    });
});
