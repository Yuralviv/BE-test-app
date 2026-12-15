import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsString, ValidateNested } from 'class-validator';
import { GeoDto } from '../../customers/dto/customer-response.dto';

export class UpdateDeviceTelemetryDto {
  @ApiProperty({
    type: GeoDto,
    example: { lat: 50.45, lng: 30.52 },
    description:
      'Current location. Appended to the stored path; identical to the last point is ignored.',
  })
  @ValidateNested()
  @Type(() => GeoDto)
  geo: GeoDto;

  @ApiProperty({
    example: '26',
    description:
      'Battery type currently applied on the device (typically 26 or 28)',
  })
  @IsString()
  batteryType: string;

  @ApiProperty({
    example: 26.4,
    description: 'Current battery voltage in volts',
  })
  @Type(() => Number)
  @IsNumber()
  batteryState: number;

  @ApiProperty({ example: '2.4.1' })
  @IsString()
  firmwareVersion: string;
}
