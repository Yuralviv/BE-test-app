import { Device } from '../../database/entities/device.entity';
import { CustomerWithDevices } from '../data/mock-customers';
import { normalizeGeoPath } from './geo-path';

export type DeviceWithModel = Device & {
  deviceModelRef: NonNullable<Device['deviceModelRef']>;
};

export function mapDevice(
  device: DeviceWithModel,
): CustomerWithDevices['devices'][number] {
  return {
    id: device.id,
    iccid: device.iccid ?? '',
    imei: device.imei ?? '',
    deviceModel: device.deviceModelRef?.name ?? '',
    batteryType: device.batteryType,
    batteryState: device.batteryState ?? 0,
    pendingBatteryType: device.pendingBatteryType ?? null,
    isStolen: device.isStolen ?? false,
    os: device.os,
    firmwareVersion: device.firmwareVersion,
    geo: normalizeGeoPath(device.geo),
    createdAt: device.createdAt.toISOString(),
    updatedAt: device.updatedAt.toISOString(),
  };
}
