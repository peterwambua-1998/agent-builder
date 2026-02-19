import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Shift } from './models/shift.model';
import { ShiftBreak } from './models/shift-break.model';
import { ShiftsService } from './shifts.service';
import { ShiftsController } from './shifts.controller';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        SequelizeModule.forFeature([Shift, ShiftBreak]),
        ClientsModule.register([
            {
                name: 'ADMIN_SERVICE',
                transport: Transport.TCP,
                options: { host: 'localhost', port: 3012 }
            }
        ])
    ],
    controllers: [ShiftsController],
    providers: [ShiftsService],
    exports: [ShiftsService]
})
export class ShiftsModule {}
