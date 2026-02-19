import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    CreatedAt,
    UpdatedAt,
    Index
} from 'sequelize-typescript';

export enum NotificationType {
    TASK_ASSIGNED = 'TASK_ASSIGNED',
    TASK_COMPLETED = 'TASK_COMPLETED',
    TASK_UPDATED = 'TASK_UPDATED',
    PERMISSION_CHANGED = 'PERMISSION_CHANGED',
    COMMENT_ADDED = 'COMMENT_ADDED',
    DEADLINE_APPROACHING = 'DEADLINE_APPROACHING',
    ROLE_CREATED = 'ROLE_CREATED',

    TICKET_ASSIGNED = 'TICKET_ASSIGNED',
    LEAD_ASSIGNED = 'LEAD_ASSIGNED',
    ORDER_ASSIGNED = 'ORDER_ASSIGNED',
    SHIFT_ASSIGNED = 'SHIFT_ASSIGNED',
    SHIFT_UNASSIGNED = 'SHIFT_UNASSINED',
    EXPIRED = 'EXPIRED',
    EXPIRY_APPROACHING = 'EXPIRY_APPROACHING'
}

@Table({
    tableName: 'notifications',
    timestamps: true
})
export class Notification extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare projectId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare userId: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    declare memberId: string;

    @AllowNull(false)
    @Column(DataType.ENUM(...Object.values(NotificationType)))
    declare type: NotificationType;

    @AllowNull(false)
    @Column(DataType.TEXT)
    declare title: string;

    @AllowNull(false)
    @Column(DataType.TEXT)
    declare message: string;

    @AllowNull(true)
    @Column(DataType.JSONB)
    declare metadata: Record<string, any>;

    @AllowNull(false)
    @Default(false)
    @Column(DataType.BOOLEAN)
    declare isRead: boolean;

    @AllowNull(true)
    @Column(DataType.DATE)
    declare readAt: Date;

    @AllowNull(true)
    @Column(DataType.STRING)
    declare actionUrl: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    declare relatedEntityId: string;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;

    @Index
    @Column(DataType.UUID)
    declare userId_index: string;

    @Index
    @Column(DataType.UUID)
    declare projectId_index: string;
}
