import { ApiProperty } from '@nestjs/swagger';

export class DeviceBatteryTypeDto {
  @ApiProperty({ example: '869091030624950' })
  imei: string;

  @ApiProperty({
    example: '26',
    description: 'Battery type currently reported/applied on the device',
  })
  batteryType: string;

  @ApiProperty({
    example: '28',
    nullable: true,
    description:
      'Admin-requested battery type. When not null, device should apply this value locally and report it via telemetry.',
  })
  pendingBatteryType: string | null;
}

export class DeviceBatteryTypeDataResponseDto {
  @ApiProperty({ type: DeviceBatteryTypeDto })
  data: DeviceBatteryTypeDto;
}
