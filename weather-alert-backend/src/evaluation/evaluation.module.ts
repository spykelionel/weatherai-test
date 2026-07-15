import { Module } from '@nestjs/common';
import { AlertsModule } from '../alerts/alerts.module';
import { RulesModule } from '../rules/rules.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { WeatherModule } from '../weather/weather.module';
import { EvaluationController } from './evaluation.controller';
import { EvaluationService } from './evaluation.service';
import { SeedService } from './seed.service';

@Module({
  imports: [WeatherModule, RulesModule, AlertsModule, SubscriptionsModule],
  controllers: [EvaluationController],
  providers: [EvaluationService, SeedService],
  exports: [EvaluationService],
})
export class EvaluationModule {}
