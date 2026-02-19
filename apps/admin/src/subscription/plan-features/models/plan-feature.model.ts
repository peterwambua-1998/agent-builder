import {
    Table,
    Column,
    Model,
    DataType,
    HasMany,
    AllowNull
} from 'sequelize-typescript';
import { PlanFeatureValue } from './plan-feature-value.model';

@Table({
    tableName: 'plan_features',
    timestamps: true
})
export class PlanFeature extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;
    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        unique: true
    })
    name: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    description: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    feature_type: string; // numeric_limit, boolean_feature, text_value

    @HasMany(() => PlanFeatureValue)
    feature_values: PlanFeatureValue[];
}
