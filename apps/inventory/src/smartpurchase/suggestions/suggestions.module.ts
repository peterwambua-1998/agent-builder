import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SuggestionsController } from './suggestions.controller';
import { SuggestionsService } from './suggestions.service';
import { POSuggestion } from './entities/po-suggestion.entity';
// import { CatalogClientModule } from "../catalog-client/catalog-client.module"
import { SuppliersModule } from '../suppliers/suppliers.module';

@Module({
    imports: [
        SequelizeModule.forFeature([POSuggestion]),
        // CatalogClientModule,
        SuppliersModule
    ],
    controllers: [SuggestionsController],
    providers: [SuggestionsService],
    exports: [SuggestionsService]
})
export class SuggestionsModule {}
