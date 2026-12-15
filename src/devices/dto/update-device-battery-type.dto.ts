import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum } from 'class-validator';
import { BatteryType } from '../../database/enums/battery-type.enum';

export class UpdateDeviceBatteryTypeDto {
  @ApiProperty({
    enum: BatteryType,
    example: BatteryType.V26,
    description:
      'Target battery type for the device (26 or 28). Applied on next device sync.',
  })
  @Transform(({ value }) =>
    value === null || value === undefined ? value : String(value),
  )
  @IsEnum(BatteryType)
  batteryType: BatteryType;
}
