import { ApiProperty } from '@nestjs/swagger';
import { DeviceMessageStatus } from '../../database/enums/device-message-status.enum';

export class DeviceMessageIssuerDto {
  @ApiProperty({ example: 'cmrcsna8b0000n260eudnhsez', nullable: true })
  id: string | null;

  @ApiProperty({ example: 'manager@motocaddy.com' })
  email: string;

  @ApiProperty({ example: 'Jane Manager' })
  name: string;
}

export class DeviceMessageDto {
  @ApiProperty({ example: 12 })
  id: number;

  @ApiProperty({ example: '869091030624950' })
  imei: string;

  @ApiProperty({ example: 'Поспішай, час минає' })
  text: string;

  @ApiProperty({
    enum: DeviceMessageStatus,
    example: DeviceMessageStatus.PENDING,
  })
  status: DeviceMessageStatus;

  @ApiProperty({ type: DeviceMessageIssuerDto })
  issuedBy: DeviceMessageIssuerDto;

  @ApiProperty({ example: '2026-12-14T18:26:00.000Z' })
  issuedAt: string;

  @ApiProperty({ example: '2026-12-14T18:27:00.000Z', nullable: true })
  resolvedAt: string | null;

  @ApiProperty({ nullable: true, example: 'Handle could not show the message' })
  failureReason: string | null;
}

export class DeviceMessageDataResponseDto {
  @ApiProperty({ type: DeviceMessageDto })
  data: DeviceMessageDto;
}

export class DeviceMessageListDataResponseDto {
  @ApiProperty({ type: [DeviceMessageDto] })
  data: DeviceMessageDto[];
}
