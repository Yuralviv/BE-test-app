import { ApiProperty } from '@nestjs/swagger';
import {
  DeviceResponseDto,
  GeoDto,
} from '../../customers/dto/customer-response.dto';
import { DeviceMessageDto } from './device-message-response.dto';

export { DeviceResponseDto, GeoDto };

export class DeviceDataResponseDto {
  @ApiProperty({ type: DeviceResponseDto })
  data: DeviceResponseDto;
}

export class DeviceTelemetryResponseDto extends DeviceResponseDto {
  @ApiProperty({
    type: [DeviceMessageDto],
    description: 'Messages still waiting for this handle, oldest first',
  })
  pendingMessages: DeviceMessageDto[];
}

export class DeviceTelemetryDataResponseDto {
  @ApiProperty({ type: DeviceTelemetryResponseDto })
  data: DeviceTelemetryResponseDto;
}
