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
            console.log(
                'DatabaseSyncService: Starting module initialization...'
            );

            // Test database connection first
            await this.testConnection();

            // Log all models that should be registered
            console.log('Registered models:', this.sequelize.models);
            console.log('Model names:', Object.keys(this.sequelize.models));

            // Sync database in development
            if (process.env.NODE_ENV === 'development') {
                console.log(
                    'DatabaseSyncService: Syncing database with alter: true...'
                );

                // Force sync for troubleshooting (WARNING: This will drop existing tables)
                // await this.sequelize.sync({ force: true });

                // Use alter for safer sync
                await this.sequelize.sync({ alter: true });

                console.log(
                    'DatabaseSyncService: Database synced successfully'
                );

                // List all tables after sync
                const queryInterface = this.sequelize.getQueryInterface();
                const tables = await queryInterface.showAllTables();
                console.log('DatabaseSyncService: Tables in database:', tables);
            }
        } catch (error) {
            console.error('DatabaseSyncService: Database sync failed:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
        }
    }

    private async testConnection() {
        try {
            await this.sequelize.authenticate();
            console.log(
                'DatabaseSyncService: Database connection established successfully.'
            );
        } catch (error) {
            console.error(
                'DatabaseSyncService: Unable to connect to the database:',
                error
            );
            throw error;
        }
    }

    // Add a method to manually sync if needed
    async syncDatabase(options?: { force?: boolean; alter?: boolean }) {
        try {
            console.log(
                'DatabaseSyncService: Manual sync started with options:',
                options
            );
            await this.sequelize.sync(options || { alter: true });
            console.log('DatabaseSyncService: Database synced manually');

            // List tables after manual sync
            const queryInterface = this.sequelize.getQueryInterface();
            const tables = await queryInterface.showAllTables();
            console.log(
                'DatabaseSyncService: Tables after manual sync:',
                tables
            );
        } catch (error) {
            console.error(
                'DatabaseSyncService: Manual database sync failed:',
                error
            );
            throw error;
        }
    }

    // Method to check current database state
    async checkDatabaseState() {
        try {
            const queryInterface = this.sequelize.getQueryInterface();
            const tables = await queryInterface.showAllTables();
            console.log('Current tables in database:', tables);

            for (const tableName of tables) {
                const columns = await queryInterface.describeTable(tableName);
                console.log(
                    `Table ${tableName} columns:`,
                    Object.keys(columns)
                );
            }

            return { tables, models: Object.keys(this.sequelize.models) };
        } catch (error) {
            console.error('Error checking database state:', error);
            throw error;
        }
    }
}
