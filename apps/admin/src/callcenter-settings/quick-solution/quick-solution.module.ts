import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { QuickSolution } from './entities/quick-solution.entity';
import { QuickSolutionService } from './quick-solution.service';
import { QuickSolutionController } from './quick-solution.controller';

@Module({
    imports: [SequelizeModule.forFeature([QuickSolution])],
    controllers: [QuickSolutionController],
    providers: [QuickSolutionService],
    exports: [QuickSolutionService]
})
export class QuickSolutionModule {}
