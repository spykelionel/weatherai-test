import { Module } from '@nestjs/common';
import {
  InMemorySubscriptionRepository,
  SUBSCRIPTION_REPOSITORY,
} from './subscription.repository';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  controllers: [SubscriptionsController],
  providers: [
    SubscriptionsService,
    // Bind the interface token to the in-memory implementation. Swap this one
    // line to change the persistence backend.
    { provide: SUBSCRIPTION_REPOSITORY, useClass: InMemorySubscriptionRepository },
  ],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
