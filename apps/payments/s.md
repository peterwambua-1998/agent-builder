I'll convert the code to use NestJS Sequelize with PostgreSQL. Here's the updated version:

**models/payment.model.ts**
```typescript
import { Column, Model, Table, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { PaymentMethod } from './payment-method.model';

@Table({
  tableName: 'payments',
  timestamps: true,
  indexes: [
    {
      fields: ['transactionId']
    }
  ]
})
export class Payment extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
    allowNull: false
  })
  id: string;

  @Column({
    type: DataType.UUID,
    allowNull: false
  })
  invoiceId: string;

  @Column({
    type: DataType.UUID,
    allowNull: false
  })
  clientId: string;

  @ForeignKey(() => PaymentMethod)
  @Column({
    type: DataType.UUID,
    allowNull: false
  })
  paymentMethodId: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  paymentMethod: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  referenceNumber: string;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false
  })
  amount: number;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  transactionReference: string;

  @Column({
    type: DataType.DATE,
    allowNull: true
  })
  paymentDate: Date;

  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  status: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  notes: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  transactionId: string;

  @Column({
    type: DataType.DATE,
    allowNull: true
  })
  transactionTime: Date;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  phoneNumber: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  customerName: string;

  @Column({
    type: DataType.JSONB,
    allowNull: true
  })
  metadata: any;

  @BelongsTo(() => PaymentMethod)
  paymentMethodEntity: PaymentMethod;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

**models/client-payment-method.model.ts**
```typescript
import { Column, Model, Table, DataType, ForeignKey, BelongsTo, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { PaymentMethod } from './payment-method.model';

@Table({
  tableName: 'client_payment_methods',
  timestamps: true
})
export class ClientPaymentMethod extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
    allowNull: false
  })
  id: string;

  @Column({
    type: DataType.UUID,
    allowNull: false
  })
  projectId: string;

  @Column({
    type: DataType.UUID,
    allowNull: false
  })
  userId: string;

  @ForeignKey(() => PaymentMethod)
  @Column({
    type: DataType.UUID,
    allowNull: false
  })
  paymentMethodId: string;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: false
  })
  isDefault: boolean;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  accountNumber: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  accountName: string;

  @Column({
    type: DataType.JSONB,
    allowNull: true
  })
  additionalInfo: any;

  @BelongsTo(() => PaymentMethod)
  paymentMethod: PaymentMethod;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

**models/payment-method.model.ts**
```typescript
import { Column, Model, Table, DataType, CreatedAt, UpdatedAt } from 'sequelize-typescript';

@Table({
  tableName: 'payment_methods',
  timestamps: true
})
export class PaymentMethod extends Model {
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
    allowNull: false
  })
  id: string;

  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  name: string;

  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  code: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  description: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  logoUrl: string;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: false
  })
  isDigital: boolean;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: false
  })
  requiresConfirmation: boolean;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  confirmationMessageTemplate: string;

  @Column({
    type: DataType.DECIMAL(5, 2),
    allowNull: true
  })
  processingFeePercentage: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: true
  })
  processingFeeFixed: number;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: true
  })
  isActive: boolean;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

**dto/setup-mpesa.dto.ts** (same as before)
```typescript
import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';

export class SetupMpesaDto {
  @IsString()
  shortcode: string;

  @IsString()
  consumerKey: string;

  @IsString()
  consumerSecret: string;

  @IsString()
  passkey: string;

  @IsOptional()
  @IsEnum(['paybill', 'till'])
  businessType?: string;

  @IsOptional()
  @IsString()
  responseType?: string;

  @IsOptional()
  @IsEnum(['sandbox', 'production'])
  environment?: string;

  @IsOptional()
  @IsString()
  accountName?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
```

**dto/initiate-stk-push.dto.ts** (same as before)
```typescript
import { IsString, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class InitiateSTKPushDto {
  @IsNumber()
  amount: number;

  @IsString()
  phoneNumber: string;

  @IsUUID()
  invoiceId: string;

  @IsOptional()
  @IsString()
  description?: string;
}
```

**mpesa.service.ts**
```typescript
import { Injectable, NotFoundException, BadRequestException, Logger, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Payment } from './models/payment.model';
import { ClientPaymentMethod } from './models/client-payment-method.model';
import { PaymentMethod } from './models/payment-method.model';
import { SetupMpesaDto } from './dto/setup-mpesa.dto';
import { InitiateSTKPushDto } from './dto/initiate-stk-push.dto';
import { MpesaService as MpesaIntegrationService } from '../services/payment/mpesa.service';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class MpesaService {
  private readonly logger = new Logger(MpesaService.name);

  constructor(
    @InjectModel(Payment)
    private paymentModel: typeof Payment,
    @InjectModel(ClientPaymentMethod)
    private clientPaymentMethodModel: typeof ClientPaymentMethod,
    @InjectModel(PaymentMethod)
    private paymentMethodModel: typeof PaymentMethod,
    private ordersService: OrdersService,
  ) {}

  async setupMpesa(userId: string, projectId: string, setupMpesaDto: SetupMpesaDto) {
    const {
      shortcode,
      consumerKey,
      consumerSecret,
      passkey,
      businessType,
      responseType,
      environment,
      accountName,
      isDefault
    } = setupMpesaDto;

    // Find M-Pesa payment method from the system
    const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
      where: { code: 'mpesa-1' }
    });

    if (!mpesaPaymentMethod) {
      throw new NotFoundException('M-Pesa payment method not found in the system');
    }

    // Check if user already has M-Pesa configured
    let clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
      where: {
        userId,
        paymentMethodId: mpesaPaymentMethod.id,
        projectId
      }
    });

    const additionalInfo = {
      shortcode,
      consumerKey,
      consumerSecret,
      passkey,
      businessType: businessType || 'paybill',
      responseType: responseType || 'Completed',
      environment: environment || 'sandbox',
      ...(clientPaymentMethod?.additionalInfo || {})
    };

    if (clientPaymentMethod) {
      await clientPaymentMethod.update({
        isDefault: isDefault === true,
        accountName: accountName || clientPaymentMethod.accountName,
        accountNumber: shortcode,
        additionalInfo
      });
    } else {
      clientPaymentMethod = await this.clientPaymentMethodModel.create({
        projectId,
        userId,
        paymentMethodId: mpesaPaymentMethod.id,
        isDefault: isDefault === true,
        accountName: accountName || 'M-Pesa Integration',
        accountNumber: shortcode,
        additionalInfo
      });
    }

    // Reload to get updated data
    await clientPaymentMethod.reload();

    return {
      id: clientPaymentMethod.id,
      userId: clientPaymentMethod.userId,
      paymentMethodId: clientPaymentMethod.paymentMethodId,
      isDefault: clientPaymentMethod.isDefault,
      accountName: clientPaymentMethod.accountName,
      accountNumber: clientPaymentMethod.accountNumber,
      additionalInfo: {
        shortcode,
        businessType: clientPaymentMethod.additionalInfo.businessType,
        environment: clientPaymentMethod.additionalInfo.environment,
        responseType: clientPaymentMethod.additionalInfo.responseType
      }
    };
  }

  async getMpesaConfig(userId: string, projectId: string) {
    const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
      where: { code: 'mpesa-1' }
    });

    if (!mpesaPaymentMethod) {
      throw new NotFoundException('M-Pesa payment method not found in system');
    }

    const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
      where: {
        userId,
        paymentMethodId: mpesaPaymentMethod.id,
        projectId
      }
    });

    if (!clientPaymentMethod) {
      throw new NotFoundException('M-Pesa configuration not found for this user');
    }

    return {
      id: clientPaymentMethod.id,
      userId: clientPaymentMethod.userId,
      paymentMethodId: clientPaymentMethod.paymentMethodId,
      isDefault: clientPaymentMethod.isDefault,
      accountName: clientPaymentMethod.accountName,
      accountNumber: clientPaymentMethod.accountNumber,
      additionalInfo: {
        shortcode: clientPaymentMethod.additionalInfo?.shortcode,
        businessType: clientPaymentMethod.additionalInfo?.businessType || 'paybill',
        environment: clientPaymentMethod.additionalInfo?.environment || 'sandbox',
        responseType: clientPaymentMethod.additionalInfo?.responseType || 'Completed',
        hasConsumerKey: !!clientPaymentMethod.additionalInfo?.consumerKey,
        hasConsumerSecret: !!clientPaymentMethod.additionalInfo?.consumerSecret,
        hasPasskey: !!clientPaymentMethod.additionalInfo?.passkey
      }
    };
  }

  async initiateSTKPush(userId: string, projectId: string, initiateSTKPushDto: InitiateSTKPushDto) {
    const { amount, phoneNumber, invoiceId, description } = initiateSTKPushDto;

    const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
      where: { userId, projectId },
      include: [{ model: PaymentMethod, as: 'paymentMethod' }]
    });

    if (!clientPaymentMethod || clientPaymentMethod.paymentMethod.code !== 'mpesa-1') {
      throw new NotFoundException('M-Pesa payment method not found for this user');
    }

    const invoice = await this.ordersService.findInvoiceById(invoiceId, userId);
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    const mpesaConfig = clientPaymentMethod.additionalInfo || {};
    if (!mpesaConfig.shortcode || !mpesaConfig.consumerKey || !mpesaConfig.consumerSecret || !mpesaConfig.passkey) {
      throw new BadRequestException('Incomplete M-Pesa configuration. Please provide shortcode, consumer key, consumer secret, and passkey.');
    }

    const mpesaService = new MpesaIntegrationService({
      shortcode: mpesaConfig.shortcode,
      consumerKey: mpesaConfig.consumerKey,
      consumerSecret: mpesaConfig.consumerSecret,
      passkey: mpesaConfig.passkey,
      responseType: mpesaConfig.responseType || 'Completed',
      environment: mpesaConfig.environment || 'sandbox',
      businessType: mpesaConfig.businessType || 'paybill'
    });

    const paymentReference = `${invoice.invoiceNumber}-${Date.now().toString().slice(-6)}`;

    const stkRequest = await this.paymentModel.create({
      invoiceId: invoice.id,
      clientId: userId,
      paymentMethodId: clientPaymentMethod.paymentMethodId,
      amount: Number(amount),
      status: 'pending',
      phoneNumber,
      referenceNumber: paymentReference,
      metadata: {
        requestType: 'stkpush',
        initiatedAt: new Date().toISOString()
      }
    });

    const stkPushResponse = await mpesaService.initiateSTKPush({
      amount,
      phoneNumber,
      invoiceNumber: invoice.invoiceNumber,
      accountReference: paymentReference,
      transactionDesc: description || `Payment for Invoice #${invoice.invoiceNumber}`,
      callbackUrl: `${process.env.SERVER_URL}/api/mpesa/stk-callback/${userId}/${stkRequest.id}`
    });

    await stkRequest.update({
      transactionId: stkPushResponse.CheckoutRequestID,
      metadata: {
        ...stkRequest.metadata,
        merchantRequestId: stkPushResponse.MerchantRequestID,
        checkoutRequestId: stkPushResponse.CheckoutRequestID,
        stkPushResponse
      }
    });

    return {
      paymentId: stkRequest.id,
      checkoutRequestId: stkPushResponse.CheckoutRequestID,
      merchantRequestId: stkPushResponse.MerchantRequestID,
      message: stkPushResponse.CustomerMessage
    };
  }

  async handleStkCallback(userId: string, paymentId: string, callbackData: any) {
    this.logger.log('STK Callback received:', { userId, paymentId, callbackData });

    const payment = await this.paymentModel.findOne({
      where: { id: paymentId, clientId: userId }
    });

    if (!payment) {
      this.logger.error(`Payment with ID ${paymentId} not found for user ${userId}`);
      return;
    }

    const stkCallback = callbackData.Body.stkCallback;
    const resultCode = stkCallback.ResultCode;
    const resultDesc = stkCallback.ResultDesc;

    const paymentUpdateData = {
      metadata: {
        ...payment.metadata,
        callbackReceived: true,
        callbackTime: new Date().toISOString(),
        resultCode,
        resultDesc,
        fullCallback: callbackData
      }
    };

    if (resultCode === 0) {
      const callbackMetadata = stkCallback.CallbackMetadata;
      let amount, mpesaReceiptNumber, transactionDate, phoneNumber;

      callbackMetadata.Item.forEach(item => {
        if (item.Name === 'Amount') amount = item.Value;
        if (item.Name === 'MpesaReceiptNumber') mpesaReceiptNumber = item.Value;
        if (item.Name === 'TransactionDate') transactionDate = item.Value;
        if (item.Name === 'PhoneNumber') phoneNumber = item.Value;
      });

      const transDate = transactionDate.toString();
      const formattedDate = new Date(
        parseInt(transDate.substring(0, 4)),
        parseInt(transDate.substring(4, 6)) - 1,
        parseInt(transDate.substring(6, 8)),
        parseInt(transDate.substring(8, 10)),
        parseInt(transDate.substring(10, 12)),
        parseInt(transDate.substring(12, 14))
      );

      Object.assign(paymentUpdateData, {
        status: 'completed',
        transactionId: mpesaReceiptNumber,
        transactionTime: formattedDate,
        amount: amount,
        phoneNumber: phoneNumber ? phoneNumber.toString() : payment.phoneNumber
      });

      // Update invoice and order through orders service
      await this.ordersService.updateInvoicePaymentStatus(payment.invoiceId, amount);
    } else {
      Object.assign(paymentUpdateData, {
        status: 'failed'
      });
    }

    await payment.update(paymentUpdateData);
  }

  async checkStkStatus(userId: string, paymentId: string) {
    const payment = await this.paymentModel.findOne({
      where: { id: paymentId, clientId: userId }
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'pending') {
      return {
        paymentId: payment.id,
        status: payment.status,
        transactionId: payment.transactionId,
        amount: payment.amount,
        timestamp: payment.transactionTime
      };
    }

    const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
      where: { userId },
      include: [{ model: PaymentMethod, as: 'paymentMethod' }]
    });

    if (!clientPaymentMethod || clientPaymentMethod.paymentMethod.code !== 'mpesa-1') {
      throw new NotFoundException('M-Pesa payment method not found for this user');
    }

    const mpesaConfig = clientPaymentMethod.additionalInfo || {};
    const mpesaService = new MpesaIntegrationService({
      shortcode: mpesaConfig.shortcode,
      consumerKey: mpesaConfig.consumerKey,
      consumerSecret: mpesaConfig.consumerSecret,
      passkey: mpesaConfig.passkey,
      environment: mpesaConfig.environment || 'sandbox'
    });

    const checkoutRequestId = payment.metadata?.checkoutRequestId;
    if (!checkoutRequestId) {
      throw new BadRequestException('No checkout request ID found for this payment');
    }

    const queryResponse = await mpesaService.queryStkPush(checkoutRequestId);

    await payment.update({
      metadata: {
        ...payment.metadata,
        statusQueryResponse: queryResponse,
        statusQueryTime: new Date().toISOString()
      }
    });

    return {
      paymentId: payment.id,
      status: payment.status,
      queryResponse
    };
  }
}
```

**mpesa.controller.ts** (same as before)
```typescript
import { Controller, Post, Get, Param, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { MpesaService } from './mpesa.service';
import { SetupMpesaDto } from './dto/setup-mpesa.dto';
import { InitiateSTKPushDto } from './dto/initiate-stk-push.dto';

@Controller('mpesa')
export class MpesaController {
  constructor(private readonly mpesaService: MpesaService) {}

  @Post('setup/:clientId/:projectId')
  async setupMpesa(
    @Param('clientId') clientId: string,
    @Param('projectId') projectId: string,
    @Body() setupMpesaDto: SetupMpesaDto
  ) {
    const data = await this.mpesaService.setupMpesa(clientId, projectId, setupMpesaDto);
    return {
      status: 'success',
      message: 'M-Pesa configuration updated successfully',
      data
    };
  }

  @Get('config/:userId/:projectId')
  async getMpesaConfig(
    @Param('userId') userId: string,
    @Param('projectId') projectId: string
  ) {
    const data = await this.mpesaService.getMpesaConfig(userId, projectId);
    return {
      success: true,
      data
    };
  }

  @Post('stk-push/:userId/:projectId')
  async initiateSTKPush(
    @Param('userId') userId: string,
    @Param('projectId') projectId: string,
    @Body() initiateSTKPushDto: InitiateSTKPushDto
  ) {
    const data = await this.mpesaService.initiateSTKPush(userId, projectId, initiateSTKPushDto);
    return {
      status: 'success',
      message: data.message,
      data: {
        paymentId: data.paymentId,
        checkoutRequestId: data.checkoutRequestId,
        merchantRequestId: data.merchantRequestId
      }
    };
  }

  @Post('stk-callback/:userId/:paymentId')
  @HttpCode(HttpStatus.OK)
  async handleStkCallback(
    @Param('userId') userId: string,
    @Param('paymentId') paymentId: string,
    @Body() callbackData: any
  ) {
    await this.mpesaService.handleStkCallback(userId, paymentId, callbackData);
    return {
      status: 'success',
      message: 'Callback received successfully'
    };
  }

  @Get('stk-status/:userId/:paymentId')
  async checkStkStatus(
    @Param('userId') userId: string,
    @Param('paymentId') paymentId: string
  ) {
    const data = await this.mpesaService.checkStkStatus(userId, paymentId);
    return {
      status: 'success',
      data
    };
  }
}
```

**mpesa.module.ts**
```typescript
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { MpesaController } from './mpesa.controller';
import { MpesaService } from './mpesa.service';
import { Payment } from './models/payment.model';
import { ClientPaymentMethod } from './models/client-payment-method.model';
import { PaymentMethod } from './models/payment-method.model';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Payment,
      ClientPaymentMethod,
      PaymentMethod
    ]),
    OrdersModule // Import to use OrdersService
  ],
  controllers: [MpesaController],
  providers: [MpesaService],
  exports: [MpesaService]
})
export class MpesaModule {}
```

**Key changes from TypeORM to Sequelize:**

1. **Models**: Use `@Table`, `@Column`, `@Model` decorators instead of `@Entity`
2. **Data Types**: Use `DataType.UUID`, `DataType.STRING`, etc. instead of TypeORM column types
3. **Relationships**: Use `@ForeignKey`, `@BelongsTo` decorators
4. **Injection**: Use `@InjectModel()` instead of `@InjectRepository()`
5. **Database Operations**: Use Sequelize model methods like `findOne()`, `create()`, `update()`, `reload()`
6. **JSON Type**: Use `DataType.JSONB` for PostgreSQL JSON fields
7. **Module**: Use `SequelizeModule.forFeature()` instead of `TypeOrmModule.forFeature()`

The DTOs and controller remain the same, maintaining the same API interface while switching the underlying ORM.