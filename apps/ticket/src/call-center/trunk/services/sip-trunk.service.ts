import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { SipTrunk }     from '../models/sip-trunk.model';
import { SipDid }       from '../models/sip-did.model';
import { AsteriskConfigService } from './asterisk-config.service';
import { CreateTrunkDto, UpdateTrunkDto, AddDidDto } from '../dto/trunk.dto';

@Injectable()
export class SipTrunkService {
    private readonly logger = new Logger(SipTrunkService.name);

    constructor(
        private readonly asteriskConfig: AsteriskConfigService
    ) {}

    // =========================================================
    // CREATE
    // =========================================================
    async createTrunk(dto: CreateTrunkDto): Promise<SipTrunk> {
        this.logger.log(`Creating trunk "${dto.trunkName}" — user: ${dto.userId}, project: ${dto.projectId}`);

        // If new trunk is primary, unset all other primaries in this project
        if (dto.isPrimary) {
            await SipTrunk.update(
                { isPrimary: false },
                { where: { userId: dto.userId, projectId: dto.projectId } }
            );
        }

        const trunk = await SipTrunk.create({
            userId:       dto.userId,
            projectId:     dto.projectId,
            sipProviderId: dto.sipProviderId || null,
            trunkName:     dto.trunkName,
            sipServer:     dto.sipServer,
            sipPort:       dto.sipPort       || 5060,
            authType:      dto.authType      || 'credentials',
            username:      dto.username      || null,
            password:      dto.password      || null,   
            transport:     dto.transport     || 'udp',
            codecs:        dto.codecs        || 'ulaw',
            fromDomain:    dto.fromDomain    || null,
            fromNumber:    dto.fromNumber    || null,
            isPrimary:     dto.isPrimary     || false,
            status:        'active',
        });

        await this.asteriskConfig.rebuildConfig();
        return trunk;
    }

    // =========================================================
    // READ — list all trunks for a user + project
    // =========================================================
    async getTrunksByProject(userId: string, projectId: string): Promise<SipTrunk[]> {
        return await SipTrunk.findAll({
            where: { userId, projectId },
            include: [{ model: SipDid }],
            order: [
                ['isPrimary', 'DESC'],
                ['createdAt', 'ASC']
            ]
        });
    }


async getPrimaryTrunk(
  userId: string,
  projectId: string,
): Promise<SipTrunk | null> {
  const trunk = await SipTrunk.findOne({
    where: {
      userId,
      projectId,
      isPrimary: true,
      status: 'active',
    },
    include: [{ model: SipDid }],
  });

  if (!trunk) {
    return await SipTrunk.findOne({
      where: { userId, projectId, status: 'active' },
      include: [{ model: SipDid }],
      order: [['createdAt', 'ASC']],
    });
  }

  return trunk;
}



    // =========================================================
    // READ — single trunk (must match userId + projectId)
    // =========================================================
    async getTrunkById(userId: string, projectId: string, trunkId: string): Promise<SipTrunk> {
        const trunk = await SipTrunk.findOne({
            where: { id: trunkId, userId, projectId },
            include: [{ model: SipDid }]
        });

        if (!trunk) {
            throw new NotFoundException(`Trunk ${trunkId} not found for user ${userId} in project ${projectId}`);
        }

        return trunk;
    }


  
        

    // =========================================================
    // UPDATE
    // =========================================================
    async updateTrunk(userId: string, projectId: string, trunkId: string, dto: UpdateTrunkDto): Promise<SipTrunk> {
        const trunk = await this.getTrunkById(userId, projectId, trunkId);

        // If switching to primary, unset others first
        if (dto.isPrimary && !trunk.isPrimary) {
            await SipTrunk.update(
                { isPrimary: false },
                { where: { userId, projectId } }
            );
        }

        await trunk.update(dto);
        await this.asteriskConfig.rebuildConfig();

        return trunk;
    }

    // =========================================================
    // DELETE
    // =========================================================
    async deleteTrunk(userId: string, projectId: string, trunkId: string): Promise<void> {
        const trunk = await this.getTrunkById(userId, projectId, trunkId);

        // Remove DIDs attached to this trunk first
        await SipDid.destroy({ where: { sipTrunkId: trunkId, userId, projectId } });

        // Remove the trunk
        await trunk.destroy();

        await this.asteriskConfig.rebuildConfig();
        this.logger.log(`Deleted trunk ${trunkId} — user: ${userId}, project: ${projectId}`);
    }

    // =========================================================
    // DIDs — add a phone number to a trunk
    // =========================================================
    async addDid(userId: string, projectId: string, trunkId: string, dto: AddDidDto): Promise<SipDid> {
        // Verify the trunk exists and belongs to this user + project
        await this.getTrunkById(userId, projectId, trunkId);

        const did = await SipDid.create({
            userId,
            projectId,
            sipTrunkId:   trunkId,
            phoneNumber:  dto.phoneNumber,
            inboundRoute: dto.inboundRoute || 'extension',
            routeTarget:  dto.routeTarget  || null,
            status:       'active',
        });

        await this.asteriskConfig.rebuildConfig();
        return did;
    }

    // =========================================================
    // DIDs — remove a phone number
    // =========================================================
    async removeDid(userId: string, projectId: string, didId: string): Promise<void> {
        const count = await SipDid.destroy({
            where: { id: didId, userId, projectId }
        });

        if (count === 0) {
            throw new NotFoundException(`DID ${didId} not found for user ${userId} in project ${projectId}`);
        }

        await this.asteriskConfig.rebuildConfig();
    }

    // =========================================================
    // DIDs — list all DIDs for a user + project
    // =========================================================
    async getDidsByProject(userId: string, projectId: string): Promise<SipDid[]> {
        return await SipDid.findAll({
            where: { userId, projectId },
            include: [{ model: SipTrunk }]
        });
    }
}