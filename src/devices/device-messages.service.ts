import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DeviceMessageStatus } from '../database/enums/device-message-status.enum';
import { Device } from '../database/entities/device.entity';
import { DeviceMessage } from '../database/entities/device-message.entity';
import { User } from '../database/entities/user.entity';
import { CreateDeviceMessageDto } from './dto/create-device-message.dto';
import { DeviceMessageDto } from './dto/device-message-response.dto';
import { ResolveDeviceMessageDto } from './dto/resolve-device-message.dto';

const MESSAGE_HISTORY_LIMIT = 100;

function normalizeImei(imei: string): string {
  const normalized = imei.trim();
  if (!normalized) {
    throw new BadRequestException('imei is required');
  }

  return normalized;
}

function parseMessageId(messageId: string): number {
  if (!/^\d+$/.test(messageId)) {
    throw new BadRequestException('Message id must be a positive integer');
  }

  return Number(messageId);
}

function toIso(value: Date): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function mapMessage(message: DeviceMessage, imei: string): DeviceMessageDto {
  return {
    id: message.id,
    imei,
    text: message.text,
    status: message.status,
    issuedBy: {
      id: message.issuedById,
      email: message.issuedByEmail,
      name: message.issuedByName,
    },
    issuedAt: toIso(message.issuedAt),
    resolvedAt: message.resolvedAt ? toIso(message.resolvedAt) : null,
    failureReason: message.failureReason,
  };
}

@Injectable()
export class DeviceMessagesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Device)
    private readonly deviceRepo: Repository<Device>,
    @InjectRepository(DeviceMessage)
    private readonly messageRepo: Repository<DeviceMessage>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async create(imei: string, data: CreateDeviceMessageDto, issuedById: string) {
    const normalizedImei = normalizeImei(imei);
    const text = data.text.trim();
    if (!text) {
      throw new BadRequestException('Message text is required');
    }

    const issuer = await this.userRepo.findOne({ where: { id: issuedById } });
    if (!issuer) {
      throw new UnauthorizedException('CRM user not found');
    }

    const now = new Date();
    const issuedByName = `${issuer.firstName} ${issuer.lastName}`.trim();

    return this.dataSource.transaction(async (manager) => {
      const device = await manager.findOne(Device, {
        where: { imei: normalizedImei },
        lock: { mode: 'pessimistic_write' },
      });

      if (!device) {
        throw new NotFoundException(
          `Device with imei ${normalizedImei} not found`,
        );
      }

      const message = manager.create(DeviceMessage, {
        deviceId: device.id,
        text,
        status: DeviceMessageStatus.PENDING,
        issuedById: issuer.id,
        issuedByEmail: issuer.email,
        issuedByName: issuedByName || issuer.email,
        issuedAt: now,
        resolvedAt: null,
        failureReason: null,
        createdAt: now,
        updatedAt: now,
      });

      const saved = await manager.save(message);
      return mapMessage(saved, device.imei ?? normalizedImei);
    });
  }

  async list(imei: string) {
    const device = await this.findDeviceByImeiOrFail(imei);
    const messages = await this.messageRepo.find({
      where: { deviceId: device.id },
      order: { issuedAt: 'DESC', id: 'DESC' },
      take: MESSAGE_HISTORY_LIMIT,
    });

    return messages.map((message) =>
      mapMessage(message, device.imei ?? imei.trim()),
    );
  }

  async listPending(imei: string) {
    const device = await this.findDeviceByImeiOrFail(imei);
    return this.listPendingForDevice(device.id, device.imei ?? imei.trim());
  }

  async listPendingForDevice(deviceId: number, imei: string) {
    const messages = await this.messageRepo.find({
      where: { deviceId, status: DeviceMessageStatus.PENDING },
      order: { issuedAt: 'ASC', id: 'ASC' },
    });

    return messages.map((message) => mapMessage(message, imei));
  }

  async resolve(
    imei: string,
    messageId: string,
    data: ResolveDeviceMessageDto,
  ) {
    const normalizedImei = normalizeImei(imei);
    const id = parseMessageId(messageId);

    return this.dataSource.transaction(async (manager) => {
      const device = await manager.findOne(Device, {
        where: { imei: normalizedImei },
      });

      if (!device) {
        throw new NotFoundException(
          `Device with imei ${normalizedImei} not found`,
        );
      }

      const message = await manager.findOne(DeviceMessage, {
        where: { id, deviceId: device.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!message) {
        throw new NotFoundException(`Message ${id} not found for this device`);
      }

      if (message.status === data.status) {
        return mapMessage(message, device.imei ?? normalizedImei);
      }

      if (message.status !== DeviceMessageStatus.PENDING) {
        throw new ConflictException(
          `Message ${id} is already ${message.status}`,
        );
      }

      message.status = data.status;
      message.resolvedAt = new Date();
      message.failureReason =
        data.status === DeviceMessageStatus.FAILED
          ? data.reason?.trim() || null
          : null;

      const saved = await manager.save(message);
      return mapMessage(saved, device.imei ?? normalizedImei);
    });
  }

  private async findDeviceByImeiOrFail(imei: string): Promise<Device> {
    const normalizedImei = normalizeImei(imei);
    const device = await this.deviceRepo.findOne({
      where: { imei: normalizedImei },
    });

    if (!device) {
      throw new NotFoundException(
        `Device with imei ${normalizedImei} not found`,
      );
    }

    return device;
  }
}
