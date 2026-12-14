import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { DeviceMessageStatus } from '../../database/enums/device-message-status.enum';

export class ResolveDeviceMessageDto {
  @ApiProperty({
    enum: [DeviceMessageStatus.CONFIRMED, DeviceMessageStatus.FAILED],
    example: DeviceMessageStatus.CONFIRMED,
  })
  @IsIn([DeviceMessageStatus.CONFIRMED, DeviceMessageStatus.FAILED])
  status: DeviceMessageStatus.CONFIRMED | DeviceMessageStatus.FAILED;

  @ApiPropertyOptional({
    example: 'Handle could not show the message',
    description: 'Stored when status is failed',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
