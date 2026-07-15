import { Controller, HttpCode, Param, Post } from "@nestjs/common";
import { Alert } from "../alerts/alert.entity";
import { EvaluationService } from "./evaluation.service";

/**
 * On-demand evaluation- invaluable for demos and testing, since it fires
 * alerts immediately instead of waiting for the next scheduled tick.
 */
@Controller()
export class EvaluationController {
  constructor(private readonly evaluation: EvaluationService) {}

  @Post("subscriptions/:id/test")
  @HttpCode(200)
  async test(
    @Param("id") id: string,
  ): Promise<{ fired: number; alerts: Alert[] }> {
    const alerts = await this.evaluation.evaluateById(id);
    return { fired: alerts.length, alerts };
  }

  @Post("evaluate")
  @HttpCode(200)
  async evaluateAll(): Promise<{ evaluated: number; fired: number }> {
    return this.evaluation.evaluateAll();
  }
}
