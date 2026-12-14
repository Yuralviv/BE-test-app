import { ApiProperty } from '@nestjs/swagger';
import { DeviceOs } from '../../database/enums/device-os.enum';
import { IsNumber } from 'class-validator';

export class GeoDto {
  @ApiProperty({ example: 51.5074 })
  @IsNumber()
  lat: number;

  @ApiProperty({ example: -0.1278 })
  @IsNumber()
  lng: number;
}

export class DeviceResponseDto {
  @ApiProperty({ example: 101 })
  id: number;

  @ApiProperty({ example: '8944501234567890123' })
  iccid: string;

  @ApiProperty({ example: '869091030624950' })
  imei: string;

  @ApiProperty({ example: 'M7 GPS' })
  deviceModel: string;

  @ApiProperty({ example: '26', description: 'Current battery type reported by the device' })
  batteryType: string;

  @ApiProperty({
    example: 26.4,
    description: 'Current battery voltage in volts',
  })
  batteryState: number;

  @ApiProperty({
    example: '28',
    nullable: true,
    description:
      'Admin-requested battery type (26 or 28). Device should apply this, then report it via telemetry.',
  })
  pendingBatteryType: string | null;

  @ApiProperty({
    example: false,
    description:
      'When true, device shows a non-dismissible screen: «Цей девайс вкрадений»',
  })
  isStolen: boolean;

  @ApiProperty({ enum: DeviceOs, example: DeviceOs.ANDROID })
  os: DeviceOs;

  @ApiProperty({ example: '2.4.1' })
  firmwareVersion: string;

  @ApiProperty({
    type: [GeoDto],
    description: 'Recorded location path, oldest point first',
    example: [{ lat: 50.45, lng: 30.52 }],
  })
  geo: GeoDto[];

  @ApiProperty({ example: '2024-03-12T10:30:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-06-28T14:22:00.000Z' })
  updatedAt: string;
}

export class CustomerWithDevicesResponseDto {
  @ApiProperty({ example: 'cust-1' })
  id: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  lastName: string;

  @ApiProperty({ example: 'john.smith@motocaddy.com' })
  email: string;

  @ApiProperty({ example: '+44123456789', nullable: true })
  phoneNumber: string | null;

  @ApiProperty({
    example: 826,
    nullable: true,
    description: 'Syncwise country id, or null',
  })
  id_country: number | null;

  @ApiProperty({ type: [DeviceResponseDto] })
  devices: DeviceResponseDto[];
}

export class CustomerListResponseDto {
  @ApiProperty({ type: [CustomerWithDevicesResponseDto] })
  data: CustomerWithDevicesResponseDto[];
}
