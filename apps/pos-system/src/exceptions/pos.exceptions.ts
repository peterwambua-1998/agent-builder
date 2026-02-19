import { HttpException, HttpStatus } from '@nestjs/common';

export class PosSystemNotFoundException extends HttpException {
    constructor(id: string) {
        super(`POS System with ID ${id} not found`, HttpStatus.NOT_FOUND);
    }
}

export class DuplicatePosSystemException extends HttpException {
    constructor(name: string) {
        super(
            `POS System with name '${name}' already exists`,
            HttpStatus.CONFLICT
        );
    }
}

export class SubscriberPosConfigNotFoundException extends HttpException {
    constructor(id: string) {
        super(
            `Subscriber POS Config with ID ${id} not found`,
            HttpStatus.NOT_FOUND
        );
    }
}

export class DuplicateSubscriberPosConfigException extends HttpException {
    constructor(subscriberId: string, posSystemId: string) {
        super(
            `Subscriber ${subscriberId} already has a configuration for POS System ${posSystemId}`,
            HttpStatus.CONFLICT
        );
    }
}

export class PosProductMappingNotFoundException extends HttpException {
    constructor(id: string) {
        super(
            `POS Product Mapping with ID ${id} not found`,
            HttpStatus.NOT_FOUND
        );
    }
}

export class PosInventorySyncNotFoundException extends HttpException {
    constructor(id: string) {
        super(
            `POS Inventory Sync with ID ${id} not found`,
            HttpStatus.NOT_FOUND
        );
    }
}

export class PosOrderSyncNotFoundException extends HttpException {
    constructor(id: string) {
        super(`POS Order Sync with ID ${id} not found`, HttpStatus.NOT_FOUND);
    }
}

export class PosSyncTaskNotFoundException extends HttpException {
    constructor(id: string) {
        super(`POS Sync Task with ID ${id} not found`, HttpStatus.NOT_FOUND);
    }
}

export class InvalidSyncDirectionException extends HttpException {
    constructor(direction: string) {
        super(
            `Invalid sync direction: ${direction}. Must be 'inbound' or 'outbound'`,
            HttpStatus.BAD_REQUEST
        );
    }
}

export class SyncTaskAlreadyRunningException extends HttpException {
    constructor(taskId: string) {
        super(`Sync task ${taskId} is already running`, HttpStatus.CONFLICT);
    }
}
