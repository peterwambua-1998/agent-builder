import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateTrunkDto, UpdateTrunkDto, AddDidDto } from './dto/trunk.dto';
import { SipTrunkService } from './services/sip-trunk.service';
import { SmsService } from './services/sms.service';



@Controller()
export class TrunkController {
  constructor(
    private readonly trunkService: SipTrunkService,
    private readonly smsService: SmsService,
  ) {}

  // ==========================================================
  // TRUNKS
  // ==========================================================

  @MessagePattern('trunks.create')
  async createTrunk(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
    } & CreateTrunkDto
  ) {
    const { userId, projectId, ...body } = payload;

    const trunk = await this.trunkService.createTrunk({
      ...body,
      userId,
      projectId,
    });

    return {
      success: true,
      message: `Trunk "${trunk.trunkName}" created. Asterisk reloaded.`,
      data: trunk,
    };
  }

  // ----------------------------------------------------------

  @MessagePattern('trunks.findAll')
  async listTrunks(
    @Payload()
    payload: { userId: string; projectId: string }
  ) {
    const trunks = await this.trunkService.getTrunksByProject(
      payload.userId,
      payload.projectId,
    );

    return { success: true, data: trunks };
  }

@MessagePattern('trunks.getPrimary')
async getPrimaryTrunk(
  @Payload()
  payload: { userId: string; projectId: string }
) {
  const trunk = await this.trunkService.getPrimaryTrunk(
    payload.userId,
    payload.projectId,
  );

  if (!trunk) {
    return {
      success: false,
      message: 'No primary trunk configured',
    };
  }

  return { success: true, data: trunk };
}


  // ----------------------------------------------------------

  @MessagePattern('trunks.findOne')
  async getTrunk(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
      trunkId: string;
    }
  ) {
    const trunk = await this.trunkService.getTrunkById(
      payload.userId,
      payload.projectId,
      payload.trunkId,
    );

    return { success: true, data: trunk };
  }

  // ----------------------------------------------------------

  @MessagePattern('trunks.update')
  async updateTrunk(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
      trunkId: string;
      update: UpdateTrunkDto;
    }
  ) {
    const { userId, projectId, trunkId, update } = payload;

    const trunk = await this.trunkService.updateTrunk(
      userId,
      projectId,
      trunkId,
      update,
    );

    return {
      success: true,
      message: 'Trunk updated. Asterisk reloaded.',
      data: trunk,
    };
  }

  // ----------------------------------------------------------

  @MessagePattern('trunks.remove')
  async deleteTrunk(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
      trunkId: string;
    }
  ) {
    await this.trunkService.deleteTrunk(
      payload.userId,
      payload.projectId,
      payload.trunkId,
    );

    return {
      success: true,
      message: 'Trunk deleted. Asterisk reloaded.',
    };
  }

  // ==========================================================
  // DIDS
  // ==========================================================

  @MessagePattern('trunks.dids.add')
  async addDid(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
      trunkId: string;
    } & AddDidDto
  ) {
    const { userId, projectId, trunkId, ...body } = payload;

    const did = await this.trunkService.addDid(
      userId,
      projectId,
      trunkId,
      body,
    );

    return { success: true, message: 'DID added.', data: did };
  }

  // ----------------------------------------------------------

  @MessagePattern('trunks.dids.findAll')
  async listDids(
    @Payload()
    payload: { userId: string; projectId: string }
  ) {
    const dids = await this.trunkService.getDidsByProject(
      payload.userId,
      payload.projectId,
    );

    return { success: true, data: dids };
  }

  // ----------------------------------------------------------

  @MessagePattern('trunks.dids.remove')
  async removeDid(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
      didId: string;
    }
  ) {
    await this.trunkService.removeDid(
      payload.userId,
      payload.projectId,
      payload.didId,
    );

    return { success: true, message: 'DID removed.' };
  }


  // ==========================================================
  // SMS
  // ==========================================================

  @MessagePattern('sms.send')
  async sendSMS(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
      to: string;
      message: string;
    }
  ) {
    const { userId, projectId, to, message } = payload;

    const result = await this.smsService.sendSMS(
      userId,
      projectId,
      to,
      message,
    );

    return {
      success: true,
      message: 'SMS sent successfully',
      data: result,
    };
  }

  // ----------------------------------------------------------

  @MessagePattern('sms.history')
  async getSMSHistory(
    @Payload()
    payload: {
      userId: string;
      projectId: string;
      limit?: number;
    }
  ) {
    const { userId, projectId, limit } = payload;

    const messages = await this.smsService.getSMSHistory(
      userId,
      projectId,
      limit || 50,
    );

    return {
      success: true,
      data: messages,
    };
  }
}