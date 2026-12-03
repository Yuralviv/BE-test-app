import { ApiProperty } from '@nestjs/swagger';
import {
  DeviceResponseDto,
  GeoDto,
} from '../../customers/dto/customer-response.dto';

export { DeviceResponseDto, GeoDto };

export class DeviceDataResponseDto {
  @ApiProperty({ type: DeviceResponseDto })
  data: DeviceResponseDto;
}
