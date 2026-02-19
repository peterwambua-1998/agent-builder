import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SubscribersService } from './subscribers.service';
import { SubscribersController } from './subscribers.controller';
import { Subscriber } from './models/subscriber.model';
import { SubscriberBilling } from './models/subscriber-billing.model';
import { SubscriberNotificationPreference } from './models/subscriber-notification-preference.model';
import { SubscriberPreference } from './models/subscriber-preference.model';
import { NotificationPreferencesService } from './notification-preferences.service';
import { NotificationPreferencesController } from './notification-preferences.controller';

@Module({
    imports: [
        SequelizeModule.forFeature([
            Subscriber,
            SubscriberBilling,
            SubscriberNotificationPreference,
            SubscriberPreference
        ])
    ],
    controllers: [SubscribersController, NotificationPreferencesController],
    providers: [SubscribersService, NotificationPreferencesService],
    exports: [SubscribersService, NotificationPreferencesService]
})
export class SubscribersModule {}
