// import { Injectable } from "@nestjs/common"
// import { SubscriptionOverride } from "./models/subscription-override.model"
// import { Subscription } from "./models/subscription.model"
// import { PlanFeature } from "../plan-features/models/plan-feature.model"
// import type { CreateSubscriptionOverrideDto } from "./dto/create-subscription-override.dto"
// import type { UpdateSubscriptionOverrideDto } from "./dto/update-subscription-override.dto"
// import { InjectModel } from "@nestjs/sequelize"

// @Injectable()
// export class SubscriptionOverridesService {
//   constructor(
//     @InjectModel(SubscriptionOverride)
//     private readonly subscriptionOverrideModel: typeof SubscriptionOverride,
//   ) {}

//   async create(createOverrideDto: CreateSubscriptionOverrideDto, userId: string): Promise<SubscriptionOverride> {
//     return this.subscriptionOverrideModel.create({ ...createOverrideDto, created_by_user_id: userId } as any)
//   }

//   async findBySubscription(subscriptionId: number, userId: string | undefined): Promise<SubscriptionOverride[]> {
//     const whereClause: any = { subscription_id: subscriptionId }
//     // if (userId) {
//     //   whereClause.created_by_user_id = userId;
//     // }
//     return this.subscriptionOverrideModel.findAll({
//       where: whereClause,
//       include: [
//         { model: Subscription, as: "subscription" },
//         { model: PlanFeature, as: "feature" },
//       ],
//       order: [["createdAt", "DESC"]],
//     })
//   }

//   async findByFeature(
//     subscriptionId: number,
//     featureId: number,
//     userId: string | undefined,
//   ): Promise<SubscriptionOverride | null> {
//     const whereClause: any = {
//       subscription_id: subscriptionId,
//       feature_id: featureId,
//     }
//     // if (userId) {
//     //   whereClause.created_by_user_id = userId;
//     // }
//     return this.subscriptionOverrideModel.findOne({
//       where: whereClause,
//       include: [
//         { model: Subscription, as: "subscription" },
//         { model: PlanFeature, as: "feature" },
//       ],
//     })
//   }

//   async findOne(id: number, userId: string | undefined): Promise<SubscriptionOverride | null> {
//     const whereClause: any = { id }
//     // if (userId) {
//     //   whereClause.created_by_user_id = userId;
//     // }
//     return this.subscriptionOverrideModel.findByPk(id, {
//       include: [
//         { model: Subscription, as: "subscription" },
//         { model: PlanFeature, as: "feature" },
//       ],
//     })
//   }

//   async update(
//     id: number,
//     updateOverrideDto: UpdateSubscriptionOverrideDto,
//     userId: string,
//   ): Promise<SubscriptionOverride | null> {
//     const [affectedCount] = await this.subscriptionOverrideModel.update(updateOverrideDto, {
//       where: { id },
//     })
//     if (affectedCount === 0) {
//       return null
//     }
//     return this.findOne(id, userId)
//   }

//   async remove(id: number, userId: string): Promise<boolean> {
//     const affectedCount = await this.subscriptionOverrideModel.destroy({
//       where: { id },
//     })
//     return affectedCount > 0
//   }

//   async removeByFeature(subscriptionId: number, featureId: number, userId: string): Promise<boolean> {
//     const affectedCount = await this.subscriptionOverrideModel.destroy({
//       where: {
//         subscription_id: subscriptionId,
//         feature_id: featureId,
//       },
//     })
//     return affectedCount > 0
//   }
// }
