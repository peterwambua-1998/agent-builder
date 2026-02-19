import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { NavigationMenuService } from './navigation-menu.service';
import { NavigationMenuController } from './navigation-menu.controller';
import { NavigationMenu } from './navigation-menu.model';

@Module({
    imports: [SequelizeModule.forFeature([NavigationMenu])],
    controllers: [NavigationMenuController],
    providers: [NavigationMenuService],
    exports: [NavigationMenuService]
})
export class NavigationMenuModule {}
