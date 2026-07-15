import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { Subscription } from './subscription.entity';
import {
  SUBSCRIPTION_REPOSITORY,
  SubscriptionRepository,
} from './subscription.repository';

@Injectable()
export class SubscriptionsService {
  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY)
    private readonly repo: SubscriptionRepository,
  ) {}

  create(dto: CreateSubscriptionDto): Subscription {
    return this.repo.create({
      label: dto.label,
      location: dto.location,
      rules: dto.rules,
    });
  }

  findAll(): Subscription[] {
    return this.repo.findAll();
  }

  findOne(id: string): Subscription {
    const found = this.repo.findById(id);
    if (!found) throw new NotFoundException(`Subscription ${id} not found`);
    return found;
  }

  remove(id: string): void {
    if (!this.repo.delete(id)) {
      throw new NotFoundException(`Subscription ${id} not found`);
    }
  }
}
