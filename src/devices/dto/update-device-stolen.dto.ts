import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateDeviceStolenDto {
  @ApiProperty({
    example: true,
    description:
      'When true, the device must show a non-dismissible stolen lock screen',
  })
  @IsBoolean()
  isStolen: boolean;
}
