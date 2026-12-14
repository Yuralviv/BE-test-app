import { ApiProperty } from '@nestjs/swagger';

export class SyncwiseLinkResponseDto {
  @ApiProperty({ example: 'cmrepi34j00018fn78vlhbmvu' })
  id_user: string;

  @ApiProperty({ example: 'john.smith@motocaddy.com' })
  email: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  lastName: string;

  @ApiProperty({ example: '+44123456789', nullable: true })
  phoneNumber: string | null;

  @ApiProperty({ example: 826, nullable: true })
  id_country: number | null;

  @ApiProperty({
    example: '869091030624950',
    description: 'IMEI that matched Syncwise id_device',
  })
  imei: string;
}

export class SyncwiseLinkDataResponseDto {
  @ApiProperty({ type: SyncwiseLinkResponseDto })
  data: SyncwiseLinkResponseDto;
}
