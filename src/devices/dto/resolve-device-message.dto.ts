import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ResolveDeviceMessageDto {
  @ApiProperty({
    enum: ['confirmed', 'failed'],
    example: 'confirmed',
    description: 'confirmed = shown on the handle, failed = could not be shown',
  })
  @IsIn(['confirmed', 'failed'])
  status: 'confirmed' | 'failed';

  @ApiPropertyOptional({
    example: 'Handle could not show the message',
    description: 'Optional note when status is failed. Not stored.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
