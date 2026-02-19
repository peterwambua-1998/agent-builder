// import { Controller } from "@nestjs/common"
// import { MessagePattern } from "@nestjs/microservices"
// import { SubscriptionOverridesService } from "./subscription-overrides.service"
// import type { CreateSubscriptionOverrideDto } from "./dto/create-subscription-override.dto"
// import type { UpdateSubscriptionOverrideDto } from "./dto/update-subscription-override.dto"
// import { ResponseUtil } from "../common/utils/response.util"

// @Controller()
// export class SubscriptionOverridesController {
//   constructor(private readonly subscriptionOverridesService: SubscriptionOverridesService) {}

//   @MessagePattern("subscription.overrides.create")
//   async create(data: { createOverrideDto: CreateSubscriptionOverrideDto; authorization?: string; userId: string }) {
//     try {
//       const result = await this.subscriptionOverridesService.create(data.createOverrideDto, data.userId)
//       return ResponseUtil.success(result, "Subscription override created successfully", 201)
//     } catch (error) {
//       return ResponseUtil.error("Failed to create subscription override", error.message, 400)
//     }
//   }

//   @MessagePattern("subscription.overrides.findBySubscription")
//   async findBySubscription(data: { subscriptionId: number; authorization?: string; userId?: string }) {
//     try {
//       const result = await this.subscriptionOverridesService.findBySubscription(data.subscriptionId, data.userId)
//       return ResponseUtil.success(result, "Subscription overrides retrieved successfully")
//     } catch (error) {
//       return ResponseUtil.error("Failed to retrieve subscription overrides", error.message, 500)
//     }
//   }

//   @MessagePattern("subscription.overrides.findByFeature")
//   async findByFeature(data: { subscriptionId: number; featureId: number; authorization?: string; userId?: string }) {
//     try {
//       const result = await this.subscriptionOverridesService.findByFeature(
//         data.subscriptionId,
//         data.featureId,
//         data.userId,
//       )
//       if (!result) {
//         return ResponseUtil.error("Subscription override not found", null, 404)
//       }
//       return ResponseUtil.success(result, "Subscription override retrieved successfully")
//     } catch (error) {
//       return ResponseUtil.error("Failed to retrieve subscription override", error.message, 500)
//     }
//   }

//   @MessagePattern("subscription.overrides.findOne")
//   async findOne(data: { id: number; authorization?: string; userId?: string }) {
//     try {
//       const result = await this.subscriptionOverridesService.findOne(data.id, data.userId)
//       if (!result) {
//         return ResponseUtil.error("Subscription override not found", null, 404)
//       }
//       return ResponseUtil.success(result, "Subscription override retrieved successfully")
//     } catch (error) {
//       return ResponseUtil.error("Failed to retrieve subscription override", error.message, 500)
//     }
//   }

//   @MessagePattern("subscription.overrides.update")
//   async update(data: {
//     id: number
//     updateOverrideDto: UpdateSubscriptionOverrideDto
//     authorization?: string
//     userId: string
//   }) {
//     try {
//       const result = await this.subscriptionOverridesService.update(data.id, data.updateOverrideDto, data.userId)
//       if (!result) {
//         return ResponseUtil.error("Subscription override not found", null, 404)
//       }
//       return ResponseUtil.success(result, "Subscription override updated successfully")
//     } catch (error) {
//       return ResponseUtil.error("Failed to update subscription override", error.message, 400)
//     }
//   }

//   @MessagePattern("subscription.overrides.remove")
//   async remove(data: { id: number; authorization?: string; userId: string }) {
//     try {
//       const result = await this.subscriptionOverridesService.remove(data.id, data.userId)
//       if (!result) {
//         return ResponseUtil.error("Subscription override not found", null, 404)
//       }
//       return ResponseUtil.success(null, "Subscription override removed successfully", 204)
//     } catch (error) {
//       return ResponseUtil.error("Failed to remove subscription override", error.message, 500)
//     }
//   }

//   @MessagePattern("subscription.overrides.removeByFeature")
//   async removeByFeature(data: { subscriptionId: number; featureId: number; authorization?: string; userId: string }) {
//     try {
//       const result = await this.subscriptionOverridesService.removeByFeature(
//         data.subscriptionId,
//         data.featureId,
//         data.userId,
//       )
//       if (!result) {
//         return ResponseUtil.error("Subscription override not found", null, 404)
//       }
//       return ResponseUtil.success(null, "Subscription override removed successfully", 204)
//     } catch (error) {
//       return ResponseUtil.error("Failed to remove subscription override", error.message, 500)
//     }
//   }
// }
