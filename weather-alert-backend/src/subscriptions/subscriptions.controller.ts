import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { Subscription } from './subscription.entity';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Post()
  create(@Body() dto: CreateSubscriptionDto): Subscription {
    return this.subscriptions.create(dto);
  }

  @Get()
  findAll(): Subscription[] {
    return this.subscriptions.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Subscription {
    return this.subscriptions.findOne(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): void {
    this.subscriptions.remove(id);
  }
}
