import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';

@Injectable()
export class DatabaseSyncService implements OnModuleInit {
    constructor(
        @InjectConnection()
        private sequelize: Sequelize
    ) {}

    async onModuleInit() {
        try {
            // Sync database in development
            if (process.env.NODE_ENV === 'development') {
                await this.sequelize.sync({ alter: true });
                console.log('Database synced successfully');
            }
        } catch (error) {
            console.error('Database sync failed:', error);
        }
    }

    // Add a method to manually sync if needed
    async syncDatabase(options?: { force?: boolean; alter?: boolean }) {
        try {
            await this.sequelize.sync(options || { alter: true });
            console.log('Database synced manually');
        } catch (error) {
            console.error('Manual database sync failed:', error);
            throw error;
        }
    }
}
