import { Module } from '@nestjs/common';
import { EvaluationModule } from '../evaluation/evaluation.module';
import { AlertSchedulerService } from './alert-scheduler.service';

@Module({
  imports: [EvaluationModule],
  providers: [AlertSchedulerService],
  exports: [AlertSchedulerService],
})
export class SchedulerModule {}
