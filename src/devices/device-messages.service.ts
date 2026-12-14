import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Device } from '../database/entities/device.entity';
import { DeviceMessage } from '../database/entities/device-message.entity';
import { User } from '../database/entities/user.entity';
import { CreateDeviceMessageDto } from './dto/create-device-message.dto';
import { DeviceMessageDto } from './dto/device-message-response.dto';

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
