import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Device } from '../database/entities/device.entity';
import { DeviceModel } from '../database/entities/device-model.entity';
import { isUniqueViolation } from '../database/utils/is-unique-violation';
import { DeviceWithModel, mapDevice } from '../customers/utils/map-device';
import { DeviceOs } from '../database/enums/device-os.enum';
import { BatteryType } from '../database/enums/battery-type.enum';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { UpdateDeviceTelemetryDto } from './dto/update-device-telemetry.dto';
import { appendGeoPoint } from '../customers/utils/geo-path';
import { DeviceMessagesService } from './device-messages.service';

const DEFAULT_DEVICE_MODEL_ID = 7;

function clearPendingIfApplied(
  device: Device,
  reportedBatteryType: string | undefined,
) {
  if (
    reportedBatteryType &&
    device.pendingBatteryType &&
    reportedBatteryType === device.pendingBatteryType
  ) {
    device.pendingBatteryType = null;
  }
}

function resolveIccid(iccid: string | undefined): string {
  return iccid?.trim() || '';
}

function deviceTimestamps() {
  const now = new Date();
  return { createdAt: now, updatedAt: now };
}

function resolveRegisterFields(data: RegisterDeviceDto) {
  return {
    batteryType: data.batteryType ?? 'Lithium',
    isStolen: false,
    os: data.os ?? DeviceOs.LINUX,
    firmwareVersion: data.firmwareVersion ?? '0.0.0',
    geo: data.geo ? appendGeoPoint([], data.geo) : [],
  };
}

@Injectable()
export class DevicesService {
  constructor(
    @InjectRepository(Device)
    private readonly deviceRepo: Repository<Device>,
    @InjectRepository(DeviceModel)
    private readonly deviceModelRepo: Repository<DeviceModel>,
    private readonly deviceMessagesService: DeviceMessagesService,
  ) {}

  async registerFromDevice(data: RegisterDeviceDto) {
    const imei = data.imei.trim();
    if (!imei) {
      throw new BadRequestException('imei is required');
    }

    const idDevice = data.id_device?.trim() || imei;
    const deviceModelId = data.id_deviceModel ?? DEFAULT_DEVICE_MODEL_ID;

    const deviceModel = await this.deviceModelRepo.findOne({
      where: { id: deviceModelId },
    });

    if (!deviceModel) {
      throw new NotFoundException(`Device model ${deviceModelId} not found`);
    }

    const existing = await this.deviceRepo.findOne({
      where: { imei },
      relations: { deviceModelRef: true },
    });

    if (existing) {
      return mapDevice(await this.applyOptionalFields(existing, data));
    }

    try {
      const fields = resolveRegisterFields(data);
      const device = await this.deviceRepo.save({
        idDevice,
        deviceModelId,
        iccid: resolveIccid(data.iccid),
        imei,
        ...fields,
        ...deviceTimestamps(),
      });

      const created = await this.deviceRepo.findOneOrFail({
        where: { id: device.id },
        relations: { deviceModelRef: true },
      });

      return mapDevice(created);
    } catch (error) {
      if (isUniqueViolation(error)) {
        const byImei = await this.deviceRepo.findOne({
          where: { imei },
          relations: { deviceModelRef: true },
        });

        if (byImei) {
          return mapDevice(await this.applyOptionalFields(byImei, data));
        }

        const byIdDevice = await this.deviceRepo.findOne({
          where: { idDevice, deviceModelId },
          relations: { deviceModelRef: true },
        });

        if (byIdDevice) {
          return mapDevice(await this.applyOptionalFields(byIdDevice, data));
        }

        throw new ConflictException(
          'Device with this id_device and model, or imei, already exists',
        );
      }
      throw error;
    }
  }

  async findAll() {
    const devices = await this.deviceRepo.find({
      relations: { deviceModelRef: true },
      order: { id: 'ASC' },
    });

    return devices.map((device) => mapDevice(device as DeviceWithModel));
  }

  async listModels() {
    const models = await this.deviceModelRepo.find({
      order: { id: 'ASC' },
    });

    return {
      resultList: models.map((model) => ({
        id_deviceModel: model.id,
        name: model.name,
      })),
    };
  }

  async updateTelemetry(imei: string, data: UpdateDeviceTelemetryDto) {
    const normalizedImei = imei.trim();
    let device = await this.deviceRepo.findOne({
      where: { imei: normalizedImei },
      relations: { deviceModelRef: true },
    });

    if (!device) {
      device = await this.deviceRepo.save({
        idDevice: normalizedImei,
        deviceModelId: DEFAULT_DEVICE_MODEL_ID,
        iccid: '',
        imei: normalizedImei,
        geo: appendGeoPoint([], data.geo),
        batteryType: data.batteryType,
        batteryState: data.batteryState,
        pendingBatteryType: null,
        isStolen: false,
        firmwareVersion: data.firmwareVersion,
        os: DeviceOs.LINUX,
        ...deviceTimestamps(),
      });

      device = await this.deviceRepo.findOneOrFail({
        where: { id: device.id },
        relations: { deviceModelRef: true },
      });
    } else {
      device.geo = appendGeoPoint(device.geo, data.geo);
      device.batteryType = data.batteryType;
      device.batteryState = data.batteryState;
      device.firmwareVersion = data.firmwareVersion;
      clearPendingIfApplied(device, data.batteryType);

      device = await this.deviceRepo.save(device);
    }

    const imeiForMessages = device.imei ?? normalizedImei;
    const [messages, pendingMessages] = await Promise.all([
      this.deviceMessagesService.listForDevice(device.id, imeiForMessages),
      this.deviceMessagesService.listPendingForDevice(
        device.id,
        imeiForMessages,
      ),
    ]);

    return {
      ...mapDevice(device as DeviceWithModel),
      messages,
      pendingMessages,
    };
  }

  async getBatteryTypeStatus(imei: string) {
    const device = await this.findDeviceByImeiOrFail(imei);

    return {
      imei: device.imei ?? imei.trim(),
      batteryType: device.batteryType,
      pendingBatteryType: device.pendingBatteryType ?? null,
    };
  }

  async setPendingBatteryType(imei: string, batteryType: BatteryType) {
    const normalizedImei = imei.trim();
    const device = await this.deviceRepo.findOne({
      where: { imei: normalizedImei },
      relations: { deviceModelRef: true },
    });

    if (!device) {
      throw new NotFoundException(
        `Device with imei ${normalizedImei} not found`,
      );
    }

    if (device.batteryType === batteryType) {
      device.pendingBatteryType = null;
    } else {
      device.pendingBatteryType = batteryType;
    }

    const updated = await this.deviceRepo.save(device);

    return mapDevice(updated as DeviceWithModel);
  }

  async getStolenStatus(imei: string) {
    const device = await this.findDeviceByImeiOrFail(imei);

    return {
      imei: device.imei ?? imei.trim(),
      isStolen: device.isStolen ?? false,
    };
  }

  async setStolenStatus(imei: string, isStolen: boolean) {
    const device = await this.findDeviceByImeiOrFail(imei);
    device.isStolen = isStolen;

    const updated = await this.deviceRepo.save(device);

    return {
      imei: updated.imei ?? imei.trim(),
      isStolen: updated.isStolen,
    };
  }

  private async findDeviceByImeiOrFail(imei: string): Promise<Device> {
    const normalizedImei = imei.trim();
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

  private async applyOptionalFields(
    device: Device,
    data: RegisterDeviceDto,
  ): Promise<DeviceWithModel> {
    if (data.iccid?.trim()) {
      device.iccid = data.iccid.trim();
    }
    if (data.batteryType) {
      device.batteryType = data.batteryType;
      clearPendingIfApplied(device, data.batteryType);
    }
    if (data.os) {
      device.os = data.os;
    }
    if (data.firmwareVersion) {
      device.firmwareVersion = data.firmwareVersion;
    }
    if (data.geo) {
      device.geo = appendGeoPoint(device.geo, data.geo);
    }

    const updated = await this.deviceRepo.save(device);

    return this.deviceRepo.findOneOrFail({
      where: { id: updated.id },
      relations: { deviceModelRef: true },
    }) as Promise<DeviceWithModel>;
  }
}
