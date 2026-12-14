import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SyncwiseLinkDto {
  @ApiProperty({ example: 'john.smith@motocaddy.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @MinLength(1)
  @MaxLength(15)
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  @IsString()
  @MinLength(1)
  @MaxLength(25)
  lastName: string;

  @ApiProperty({ example: '+44123456789' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  phoneNumber: string;

  @ApiPropertyOptional({
    example: 826,
    nullable: true,
    description: 'Selected Syncwise country id, or null',
  })
  @Transform(({ value }) =>
    value === null || value === undefined || value === ''
      ? null
      : Number(value),
  )
  @IsOptional()
  @IsInt()
  id_country?: number | null;

  @ApiProperty({
    example: '869091030624950',
    description: 'Syncwise id_device. This value is the device IMEI.',
  })
  @IsString()
  @IsNotEmpty()
  id_device: string;
}
