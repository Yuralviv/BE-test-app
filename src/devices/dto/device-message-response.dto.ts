import { ApiProperty } from '@nestjs/swagger';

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

  @ApiProperty({ type: DeviceMessageIssuerDto })
  issuedBy: DeviceMessageIssuerDto;

  @ApiProperty({ example: '2026-12-14T18:26:00.000Z' })
  issuedAt: string;
}

export class DeviceMessageDataResponseDto {
  @ApiProperty({ type: DeviceMessageDto })
  data: DeviceMessageDto;
}

export class DeviceMessageListDataResponseDto {
  @ApiProperty({ type: [DeviceMessageDto] })
  data: DeviceMessageDto[];
}

export class DeviceMessageDeletedDto {
  @ApiProperty({ example: 'Message deleted' })
  message: string;
}

export class DeviceMessageDeletedDataResponseDto {
  @ApiProperty({ type: DeviceMessageDeletedDto })
  data: DeviceMessageDeletedDto;
}
