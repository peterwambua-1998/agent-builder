// import { Injectable } from '@nestjs/common';
// import { ConfigService } from '@nestjs/config';
// import { Lead } from '../../models/lead.model';

// @Injectable()
// export class AiService {
//   constructor(private readonly configService: ConfigService) {
//     // ConfigService available for future AI API configuration
//   }

//   async analyzeLeadQuality(lead: Lead): Promise<any> {
//     // Simplified AI analysis without external dependencies
//     // In a real implementation, this would call OpenAI, Claude, or other AI services

//     const confidence = this.calculateConfidence(lead);
//     const recommendations = this.generateRecommendations(lead);
//     const riskFactors = this.identifyRiskFactors(lead);
//     const estimatedConversionProbability = this.estimateConversionProbability(lead);

//     return {
//       confidence,
//       recommendations,
//       riskFactors,
//       nextBestActions: this.suggestNextActions(lead),
//       estimatedConversionProbability,
//     };
//   }

//   async suggestLeadQualification(lead: Lead): Promise<{
//     isQualified: boolean;
//     qualificationScore: number;
//     reasons: string[];
//     missingInformation: string[];
//   }> {
//     const qualificationScore = this.calculateQualificationScore(lead);
//     const isQualified = qualificationScore >= 70;
//     const reasons = this.getQualificationReasons(lead, qualificationScore);
//     const missingInformation = this.identifyMissingInformation(lead);

//     return {
//       isQualified,
//       qualificationScore,
//       reasons,
//       missingInformation,
//     };
//   }

//   async generateFollowUpStrategy(lead: Lead, activities: any[]): Promise<{
//     strategy: string;
//     suggestedActions: string[];
//     bestTimeToContact: string;
//     messagingTips: string[];
//   }> {
//     const strategy = this.determineStrategy(lead, activities);
//     const suggestedActions = this.suggestActions(lead, activities);
//     const bestTimeToContact = this.suggestBestContactTime(lead);
//     const messagingTips = this.generateMessagingTips(lead);

//     return {
//       strategy,
//       suggestedActions,
//       bestTimeToContact,
//       messagingTips,
//     };
//   }

//   private calculateConfidence(lead: Lead): number {
//     let confidence = 50; // Base confidence

//     // Boost confidence based on data completeness
//     if (lead.budget) confidence += 15;
//     if (lead.potentialClientId) confidence += 15;
//     if (lead.potentialContactId) confidence += 20;

//     return Math.min(confidence, 100);
//   }

//   private generateRecommendations(lead: Lead): string[] {
//     const recommendations: string[] = [];

//     if (lead.score > 80) {
//       recommendations.push('Prioritize immediate follow-up - high-value lead');
//     } else if (lead.score < 40) {
//       recommendations.push('Consider nurture campaign before direct sales contact');
//     }

//     if (!lead.budget) {
//       recommendations.push('Qualify budget during next interaction');
//     }

//     if (lead.products && lead.products.length > 0) {
//       recommendations.push(`Focus discussion on ${lead.products.join(', ')}`);
//     }

//     return recommendations;
//   }

//   private identifyRiskFactors(lead: Lead): string[] {
//     const riskFactors: string[] = [];

//     if (!lead.authority) {
//       riskFactors.push('Decision-making authority unclear');
//     }

//     if (!lead.budget) {
//       riskFactors.push('Budget not qualified');
//     }

//     if (!lead.timeline) {
//       riskFactors.push('Purchase timeline unknown');
//     }

//     if (lead.score < 30) {
//       riskFactors.push('Low engagement score indicates limited interest');
//     }

//     const daysSinceCreated = Math.floor(
//       (new Date().getTime() - new Date(lead.createdAt).getTime()) / (1000 * 60 * 60 * 24)
//     );

//     if (daysSinceCreated > 30 && !lead.lastContactedAt) {
//       riskFactors.push('Lead aging without contact - may lose interest');
//     }

//     return riskFactors;
//   }

//   private estimateConversionProbability(lead: Lead): number {
//     let probability = lead.score || 50;

//     // Adjust based on BANT qualification
//     if (lead.bantScore?.overall) {
//       probability = (probability + lead.bantScore.overall) / 2;
//     }

//     // Adjust based on engagement
//     if (lead.lastContactedAt) {
//       const daysSinceLastContact = Math.floor(
//         (new Date().getTime() - new Date(lead.lastContactedAt).getTime()) / (1000 * 60 * 60 * 24)
//       );

//       if (daysSinceLastContact <= 7) {
//         probability += 10;
//       } else if (daysSinceLastContact > 30) {
//         probability -= 15;
//       }
//     }

//     return Math.max(0, Math.min(100, probability));
//   }

//   private suggestNextActions(lead: Lead): string[] {
//     const actions: string[] = [];

//     if (!lead.lastContactedAt) {
//       actions.push('Make initial contact via email or phone');
//     } else {
//       const daysSinceLastContact = Math.floor(
//         (new Date().getTime() - new Date(lead.lastContactedAt).getTime()) / (1000 * 60 * 60 * 24)
//       );

//       if (daysSinceLastContact > 7) {
//         actions.push('Follow up on previous conversation');
//       }
//     }

//     if (lead.score > 70) {
//       actions.push('Schedule demo or product presentation');
//     }

//     if (!lead.budget) {
//       actions.push('Conduct budget qualification call');
//     }

//     if (lead.products && lead.products.length > 0) {
//       actions.push(`Prepare customized presentation for ${lead.products.join(', ')}`);
//     }

//     return actions;
//   }

//   private calculateQualificationScore(lead: Lead): number {
//     let score = 0;

//     // Budget (25 points)
//     if (lead.budget) {
//       if (lead.budget == 'Allocated') score += 25;
//       else if (lead.budget == 'under_consideration') score += 20;
//       else if (lead.budget == 'not_allocated') score += 15;
//       else score += 10;
//     }

//     // Authority (25 points)
//     if (lead.authority) {
//       const authorityKeywords = ['decision', 'maker', 'approve', 'budget', 'CEO', 'CTO', 'Director'];
//       const matches = authorityKeywords.filter(keyword =>
//         lead.authority.toLowerCase().includes(keyword.toLowerCase())
//       ).length;
//       score += Math.min(matches * 5, 25);
//     }

//     // Need (25 points)
//     if (lead.need) {
//       const needLength = lead.need.length;
//       if (needLength > 200) score += 25;
//       else if (needLength > 100) score += 20;
//       else if (needLength > 50) score += 15;
//       else score += 10;
//     }

//     // Timeline (25 points)
//     if (lead.timeline) {
//       const daysUntilTimeline = Math.floor(
//         (new Date(lead.timeline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
//       );
//       if (daysUntilTimeline <= 30) score += 25;
//       else if (daysUntilTimeline <= 90) score += 20;
//       else if (daysUntilTimeline <= 180) score += 15;
//       else score += 10;
//     }

//     return Math.min(score, 100);
//   }

//   private getQualificationReasons(lead: Lead, score: number): string[] {
//     const reasons: string[] = [];

//     if (score >= 70) {
//       reasons.push('Strong BANT qualification indicators');
//       if (lead.budget && lead.budget == 'allocated') {
//         reasons.push('Adequate budget confirmed');
//       }
//       if (lead.authority) {
//         reasons.push('Decision-making authority identified');
//       }
//       if (lead.need) {
//         reasons.push('Clear business need articulated');
//       }
//       if (lead.timeline) {
//         reasons.push('Purchase timeline established');
//       }
//     } else {
//       reasons.push('BANT qualification incomplete');
//       if (!lead.budget) {
//         reasons.push('Budget not qualified');
//       }
//       if (!lead.authority) {
//         reasons.push('Decision-making authority unclear');
//       }
//       if (!lead.need) {
//         reasons.push('Business need not clearly defined');
//       }
//       if (!lead.timeline) {
//         reasons.push('Purchase timeline not established');
//       }
//     }

//     return reasons;
//   }

//   private identifyMissingInformation(lead: Lead): string[] {
//     const missing: string[] = [];

//     if (!lead.budget) missing.push('Budget range');
//     if (!lead.authority) missing.push('Decision-making authority');
//     if (!lead.need) missing.push('Business need description');
//     if (!lead.timeline) missing.push('Purchase timeline');

//     return missing;
//   }

//   private determineStrategy(lead: Lead, activities: any[]): string {
//     const score = lead.score || 0;

//     if (score > 80) {
//       return 'High-priority direct sales approach with immediate follow-up';
//     } else if (score > 60) {
//       return 'Consultative selling approach with value-focused messaging';
//     } else if (score > 40) {
//       return 'Educational nurture strategy to build interest and trust';
//     } else {
//       return 'Long-term nurture campaign with valuable content sharing';
//     }
//   }

//   private suggestActions(lead: Lead, activities: any[]): string[] {
//     const actions: string[] = [];
//     const hasRecentActivity = activities.some(a =>
//       new Date(a.activityDate) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
//     );

//     if (!hasRecentActivity) {
//       actions.push('Re-engage with personalized outreach');
//     }

//     if (lead.score > 70) {
//       actions.push('Schedule product demo');
//       actions.push('Prepare custom proposal');
//     } else {
//       actions.push('Share relevant case studies');
//       actions.push('Invite to webinar or educational content');
//     }

//     if (!lead.budget) {
//       actions.push('Conduct discovery call to understand budget');
//     }

//     return actions;
//   }

//   private suggestBestContactTime(_lead: Lead): string {
//     // Default to general business hours since jobTitle is now in contact
//     return 'Mid-morning to early afternoon (10 AM - 3 PM)';
//   }

//   private generateMessagingTips(lead: Lead): string[] {
//     const tips: string[] = [];

//     if (lead.products && lead.products.length > 0) {
//       tips.push(`Focus on ${lead.products.join(', ')} benefits and ROI`);
//     }

//     if (lead.score > 70) {
//       tips.push('Use direct, results-focused language');
//       tips.push('Include specific data and metrics');
//     } else {
//       tips.push('Lead with educational value and insights');
//       tips.push('Build credibility with social proof and testimonials');
//     }

//     if (!lead.authority) {
//       tips.push('Ask about decision-making process and key stakeholders');
//     }

//     tips.push('Keep initial messages concise and value-focused');
//     tips.push('Include clear call-to-action');

//     return tips;
//   }
// }
