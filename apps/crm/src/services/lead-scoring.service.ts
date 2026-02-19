import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import {
    Lead,
    BudgetStatus,
    AuthorityLevel,
    NeedLevel,
    TimelineRange
} from '../models/lead.model';
import { LeadScore } from '../models/lead-score.model';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface BANTScores {
    budget: number;
    authority: number;
    need: number;
    timeline: number;
}

@Injectable()
export class LeadScoringService {
    constructor(
        @InjectModel(Lead)
        private readonly leadModel: typeof Lead,
        @InjectModel(LeadScore)
        private readonly leadScoreModel: typeof LeadScore,
        private readonly eventEmitter: EventEmitter2
    ) {}

    async calculateAndUpdateScore(lead: Lead): Promise<LeadScore> {
        // Calculate BANT score
        const bantScore = this.calculateBantScore(lead);

        // Calculate weighted overall score
        const finalScore = Math.round(
            bantScore.budget * 0.3 +
                bantScore.authority * 0.25 +
                bantScore.need * 0.25 +
                bantScore.timeline * 0.2
        );

        // Update lead score
        await lead.update({
            score: finalScore
        });

        // Create score history record
        const scoreRecord = await this.leadScoreModel.create({
            leadId: lead.id,
            score: finalScore,
            reason: this.generateScoreReason(bantScore),
            factors: {
                budget: bantScore.budget,
                authority: bantScore.authority,
                need: bantScore.need,
                timeline: bantScore.timeline
            },
            aiInsights: {
                confidence: this.calculateConfidence(bantScore),
                recommendations: this.generateRecommendations(
                    finalScore,
                    bantScore
                ),
                riskFactors: this.identifyRiskFactors(bantScore)
            }
        });

        // Emit score change event
        this.eventEmitter.emit('lead.score.updated', {
            lead,
            score: finalScore
        });

        return scoreRecord;
    }

    private calculateBantScore(lead: Lead): BANTScores {
        const scores: BANTScores = {
            budget: 0,
            authority: 0,
            need: 0,
            timeline: 0
        };

        // Budget scoring based on enum values
        if (lead.budget) {
            switch (lead.budget) {
                case BudgetStatus.ALLOCATED:
                    scores.budget = 100;
                    break;
                case BudgetStatus.UNDER_CONSIDERATION:
                    scores.budget = 60;
                    break;
                case BudgetStatus.NOT_ALLOCATED:
                    scores.budget = 20;
                    break;
            }
        }

        // Authority scoring based on enum values
        if (lead.authority) {
            switch (lead.authority) {
                case AuthorityLevel.DECISION_MAKER:
                    scores.authority = 100;
                    break;
                case AuthorityLevel.APPROVER:
                    scores.authority = 80;
                    break;
                case AuthorityLevel.INFLUENCER:
                    scores.authority = 60;
                    break;
                case AuthorityLevel.END_USER:
                    scores.authority = 40;
                    break;
                case AuthorityLevel.UNKNOWN:
                    scores.authority = 20;
                    break;
            }
        }

        // Need scoring based on enum values
        if (lead.need) {
            switch (lead.need) {
                case NeedLevel.CRITICAL:
                    scores.need = 100;
                    break;
                case NeedLevel.HIGH:
                    scores.need = 80;
                    break;
                case NeedLevel.MEDIUM:
                    scores.need = 60;
                    break;
                case NeedLevel.LOW:
                    scores.need = 40;
                    break;
                case NeedLevel.UNKNOWN:
                    scores.need = 20;
                    break;
            }
        }

        // Timeline scoring based on enum values
        if (lead.timeline) {
            switch (lead.timeline) {
                case TimelineRange.IMMEDIATE:
                    scores.timeline = 100;
                    break;
                case TimelineRange.ONE_TO_THREE_MONTHS:
                    scores.timeline = 80;
                    break;
                case TimelineRange.THREE_TO_SIX_MONTHS:
                    scores.timeline = 60;
                    break;
                case TimelineRange.SIX_TO_TWELVE_MONTHS:
                    scores.timeline = 40;
                    break;
                case TimelineRange.UNKNOWN:
                    scores.timeline = 20;
                    break;
            }
        }

        return scores;
    }

    private generateScoreReason(bantScore: BANTScores): string {
        const reasons: string[] = [];

        if (bantScore.budget >= 80) reasons.push('Strong budget allocation');
        else if (bantScore.budget < 40) reasons.push('Limited budget');

        if (bantScore.authority >= 80)
            reasons.push('High decision-making authority');
        else if (bantScore.authority < 40)
            reasons.push('Low decision-making authority');

        if (bantScore.need >= 80) reasons.push('Critical business need');
        else if (bantScore.need < 40) reasons.push('Low urgency need');

        if (bantScore.timeline >= 80) reasons.push('Immediate timeline');
        else if (bantScore.timeline < 40) reasons.push('Extended timeline');

        if (reasons.length === 0) {
            return 'BANT assessment in progress';
        }

        return reasons.join(', ');
    }

    private calculateConfidence(bantScore: BANTScores): number {
        // Confidence is based on how many BANT criteria are filled
        const filledCriteria = [
            bantScore.budget > 0,
            bantScore.authority > 0,
            bantScore.need > 0,
            bantScore.timeline > 0
        ].filter(Boolean).length;

        return Math.round((filledCriteria / 4) * 100);
    }

    private generateRecommendations(
        score: number,
        bantScore: BANTScores
    ): string[] {
        const recommendations: string[] = [];

        if (bantScore.budget < 60) {
            recommendations.push(
                'Discuss budget allocation and ROI justification'
            );
        }
        if (bantScore.authority < 60) {
            recommendations.push('Connect with decision-makers');
        }
        if (bantScore.need < 60) {
            recommendations.push(
                'Identify and validate critical business needs'
            );
        }
        if (bantScore.timeline < 60) {
            recommendations.push('Create urgency and define clear timeline');
        }

        if (score >= 80) {
            recommendations.push(
                'High-quality lead - prioritize immediate follow-up'
            );
        } else if (score >= 60) {
            recommendations.push(
                'Good potential - nurture with targeted content'
            );
        }

        return recommendations.length > 0
            ? recommendations
            : ['Complete BANT qualification'];
    }

    private identifyRiskFactors(bantScore: BANTScores): string[] {
        const risks: string[] = [];

        if (bantScore.budget < 40) {
            risks.push('Budget not allocated');
        }
        if (bantScore.authority < 40) {
            risks.push('Limited decision-making power');
        }
        if (bantScore.need < 40) {
            risks.push('Low business need urgency');
        }
        if (bantScore.timeline < 40) {
            risks.push('Extended purchase timeline');
        }

        return risks;
    }

    async bulkScoreLeads(leadIds: string[]): Promise<void> {
        const leads = await this.leadModel.findAll({
            where: { id: leadIds }
        });

        for (const lead of leads) {
            await this.calculateAndUpdateScore(lead);
        }
    }
}
