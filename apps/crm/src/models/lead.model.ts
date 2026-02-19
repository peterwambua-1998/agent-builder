import {
    Table,
    Column,
    Model,
    DataType,
    HasMany,
    BelongsTo,
    ForeignKey,
    BeforeCreate,
    BeforeUpdate,
    Index
} from 'sequelize-typescript';
import { LeadActivity } from './lead-activity.model';
import { LeadScore } from './lead-score.model';
import { LeadFollowUp } from './lead-follow-up.model';
import { PotentialClient } from './potential-client.model';
import { PotentialContact } from './potential-contact.model';

export enum LeadStatus {
    NEW = 'NEW',
    CONTACTED = 'CONTACTED',
    QUALIFIED = 'QUALIFIED',
    UNQUALIFIED = 'UNQUALIFIED',
    CONVERTED = 'CONVERTED',
    LOST = 'LOST'
}

export enum QualificationStatus {
    PENDING = 'PENDING',
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED'
}

// BANT Qualification Enums
export enum BudgetStatus {
    ALLOCATED = 'Allocated',
    UNDER_CONSIDERATION = 'Under Consideration',
    NOT_ALLOCATED = 'Not Allocated'
}

export enum AuthorityLevel {
    DECISION_MAKER = 'Decision Maker',
    APPROVER = 'Approver',
    INFLUENCER = 'Influencer',
    END_USER = 'End User',
    UNKNOWN = 'Unknown'
}

export enum NeedLevel {
    CRITICAL = 'Critical',
    HIGH = 'High',
    MEDIUM = 'Medium',
    LOW = 'Low',
    UNKNOWN = 'Unknown'
}

export enum TimelineRange {
    IMMEDIATE = 'Immediate(<Month)',
    ONE_TO_THREE_MONTHS = '1-3Months',
    THREE_TO_SIX_MONTHS = '3-6Months',
    SIX_TO_TWELVE_MONTHS = '6-12Months',
    UNKNOWN = 'Unknown'
}

export enum LeadSource {
    WEBSITE = 'WEBSITE',
    CHATBOT = 'CHATBOT',
    SOCIAL_MEDIA = 'SOCIAL_MEDIA',
    MANUAL = 'MANUAL',
    EMAIL = 'EMAIL',
    PHONE = 'PHONE',
    REFERRAL = 'REFERRAL',
    CART = 'CART'
}

export enum LeadPriority {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    CRITICAL = 'CRITICAL'
}

export enum LeadCategory {
    HOT = 'HOT',
    WARM = 'WARM',
    COLD = 'COLD'
}

@Table({
    tableName: 'leads',
    timestamps: true,
    paranoid: false,
    indexes: [
        // { fields: ['email'] },
        // { fields: ['phone'] },
        // { fields: ['status'] },
        // { fields: ['assignedTo'] },
        { fields: ['createdAt'] }
        // { fields: ['score'] },
    ]
})
export class Lead extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @ForeignKey(() => PotentialClient)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare potentialClientId: string;

    @ForeignKey(() => PotentialContact)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare potentialContactId: string;

    // References to existing Client/Contact from Orders service (for leads linked to actual clients)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare existingClientId: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare existingContactId: string;

    // Temporary storage for new contact data when linking to existing client
    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    declare newContactData: {
        name: string;
        email: string;
        phone: string;
        position?: string;
        department?: string;
        physicalAddress?: string;
    };

    @Column({
        type: DataType.ENUM(...Object.values(LeadSource)),
        allowNull: false,
        defaultValue: LeadSource.MANUAL
    })
    declare source: LeadSource;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        defaultValue: {}
    })
    declare sourceMetadata: {
        chatbotConversationId?: string;
        formId?: string;
        socialMediaPlatform?: string;
        socialMediaProfileUrl?: string;
        emailEngagement?: {
            opens?: number;
            clicks?: number;
        };
        websiteVisits?: number;
        referredBy?: string;
        landingPage?: string;
        utmSource?: string;
        utmMedium?: string;
        utmCampaign?: string;
        contentDownloads?: number;
    };

    @Column({
        type: DataType.ENUM(...Object.values(LeadStatus)),
        defaultValue: LeadStatus.NEW,
        allowNull: false
    })
    declare status: LeadStatus;

    @Column({
        type: DataType.ENUM(...Object.values(LeadPriority)),
        defaultValue: LeadPriority.MEDIUM,
        allowNull: false
    })
    declare priority: LeadPriority;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0,
        allowNull: false,
        validate: {
            min: 0,
            max: 100
        }
    })
    declare score: number;

    @Column({
        type: DataType.ENUM(...Object.values(LeadCategory)),
        allowNull: true
    })
    declare category: LeadCategory;

    // BANT Qualification Fields
    @Column({
        type: DataType.ENUM(...Object.values(BudgetStatus)),
        allowNull: true
    })
    declare budget: BudgetStatus;

    @Column({
        type: DataType.ENUM(...Object.values(AuthorityLevel)),
        allowNull: true
    })
    declare authority: AuthorityLevel;

    @Column({
        type: DataType.ENUM(...Object.values(NeedLevel)),
        allowNull: true
    })
    declare need: NeedLevel;

    @Column({
        type: DataType.ENUM(...Object.values(TimelineRange)),
        allowNull: true
    })
    declare timeline: TimelineRange;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        defaultValue: []
    })
    declare tags: string[];

    @Column({
        type: DataType.JSON,
        allowNull: true,
        defaultValue: []
    })
    declare products: any[]; // Products of interest

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare notes: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare assignedTo: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare createdBy: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare lastContactedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare nextFollowUpAt: Date;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare communicationChannel: string;

    // Qualification fields
    @Column({
        type: DataType.ENUM(...Object.values(QualificationStatus)),
        defaultValue: QualificationStatus.PENDING,
        allowNull: false
    })
    declare qualificationStatus: QualificationStatus;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare qualifiedAt: Date;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare qualifiedBy: string;

    @HasMany(() => LeadActivity)
    declare activities: LeadActivity[];

    @HasMany(() => LeadScore)
    declare scoreHistory: LeadScore[];

    @HasMany(() => LeadFollowUp)
    declare followUps: LeadFollowUp[];

    @BelongsTo(() => PotentialClient)
    declare client: PotentialClient;

    @BelongsTo(() => PotentialContact)
    declare contact: PotentialContact;

    @BeforeCreate
    @BeforeUpdate
    static async calculateOverallScore(_instance: Lead) {
        // Score is calculated in the lead-scoring service during qualification
        // This hook is kept for any future automatic score calculations
    }
}
