import { ApiProperty } from '@nestjs/swagger';

export class DeviceStolenDto {
  @ApiProperty({ example: '869091030624950' })
  imei: string;

  @ApiProperty({
    example: false,
    description:
      'When true, device shows a non-dismissible screen: «Цей девайс вкрадений»',
  })
  isStolen: boolean;
}

export class DeviceStolenDataResponseDto {
  @ApiProperty({ type: DeviceStolenDto })
  data: DeviceStolenDto;
}
