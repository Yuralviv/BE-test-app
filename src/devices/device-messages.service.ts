import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Device } from '../database/entities/device.entity';
import { DeviceMessage } from '../database/entities/device-message.entity';
import { User } from '../database/entities/user.entity';
import { CreateDeviceMessageDto } from './dto/create-device-message.dto';
import {
  DeviceMessageDto,
  DevicePendingMessageDto,
} from './dto/device-message-response.dto';
import { ResolveDeviceMessageDto } from './dto/resolve-device-message.dto';

const MESSAGE_HISTORY_LIMIT = 100;

function normalizeImei(imei: string): string {
  const normalized = imei.trim();
  if (!normalized) {
    throw new BadRequestException('imei is required');
  }

  return normalized;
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
    issuedBy: {
      id: message.issuedById,
      email: message.issuedByEmail,
      name: message.issuedByName,
    },
    issuedAt: toIso(message.issuedAt),
  };
}

function mapPending(
  message: DeviceMessage,
  imei: string,
): DevicePendingMessageDto {
  return {
    ...mapMessage(message, imei),
    status: 'pending',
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
      });

      if (!device) {
        throw new NotFoundException(
          `Device with imei ${normalizedImei} not found`,
        );
      }

      const message = manager.create(DeviceMessage, {
        deviceId: device.id,
        text,
        issuedById: issuer.id,
        issuedByEmail: issuer.email,
        issuedByName: issuedByName || issuer.email,
        issuedAt: now,
        deliveredAt: null,
        createdAt: now,
        updatedAt: now,
      });

      const saved = await manager.save(message);
      return mapMessage(saved, device.imei ?? normalizedImei);
    });
  }

  async list(imei: string) {
    const device = await this.findDeviceByImeiOrFail(imei);
    return this.listForDevice(device.id, device.imei ?? imei.trim());
  }

  async listPending(imei: string) {
    const device = await this.findDeviceByImeiOrFail(imei);
    return this.listPendingForDevice(device.id, device.imei ?? imei.trim());
  }

  async listPendingForDevice(deviceId: number, imei: string) {
    const messages = await this.messageRepo.find({
      where: { deviceId, deliveredAt: IsNull() },
      order: { issuedAt: 'ASC', id: 'ASC' },
    });

    return messages.map((message) => mapPending(message, imei));
  }

  async markDelivered(
    imei: string,
    messageId: number,
    data: ResolveDeviceMessageDto,
  ) {
    if (data.status !== 'confirmed' && data.status !== 'failed') {
      throw new BadRequestException('status must be confirmed or failed');
    }

    const device = await this.findDeviceByImeiOrFail(imei);
    const message = await this.messageRepo.findOne({
      where: { id: messageId, deviceId: device.id },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (!message.deliveredAt) {
      message.deliveredAt = new Date();
      await this.messageRepo.save(message);
    }

    return mapMessage(message, device.imei ?? imei.trim());
  }

  async remove(imei: string, messageId: number) {
    const device = await this.findDeviceByImeiOrFail(imei);
    const result = await this.messageRepo.delete({
      id: messageId,
      deviceId: device.id,
    });

    if (!result.affected) {
      throw new NotFoundException('Message not found');
    }

    return { message: 'Message deleted' };
  }

  async listForDevice(deviceId: number, imei: string) {
    const messages = await this.messageRepo.find({
      where: { deviceId },
      order: { issuedAt: 'DESC', id: 'DESC' },
      take: MESSAGE_HISTORY_LIMIT,
    });

    return messages.map((message) => mapMessage(message, imei));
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
