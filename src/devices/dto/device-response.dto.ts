import { ApiProperty } from '@nestjs/swagger';
import {
  DeviceResponseDto,
  GeoDto,
} from '../../customers/dto/customer-response.dto';
import {
  DeviceMessageDto,
  DevicePendingMessageDto,
} from './device-message-response.dto';

export { DeviceResponseDto, GeoDto };

export class DeviceDataResponseDto {
  @ApiProperty({ type: DeviceResponseDto })
  data: DeviceResponseDto;
}

export class DeviceTelemetryResponseDto extends DeviceResponseDto {
  @ApiProperty({
    type: [DeviceMessageDto],
    description: 'Newest messages sent to this handle',
  })
  messages: DeviceMessageDto[];

  @ApiProperty({
    type: [DevicePendingMessageDto],
    description:
      'Messages the handle has not shown yet, oldest first. Same list as GET /devices/:imei/messages/pending.',
  })
  pendingMessages: DevicePendingMessageDto[];
}

export class DeviceTelemetryDataResponseDto {
  @ApiProperty({ type: DeviceTelemetryResponseDto })
  data: DeviceTelemetryResponseDto;
}
