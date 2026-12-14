import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../database/enums/user-role.enum';

const CRM_STAFF_ROLES = [UserRole.MANAGER, UserRole.ADMIN] as const;

function trimString({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateAdminDto {
  @ApiPropertyOptional({ example: 'new@motocaddy.com' })
  @IsOptional()
  @Transform(trimString)
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'New' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: 'User' })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({
    example: 'Password1!',
    minLength: 8,
    maxLength: 32,
    description: 'New login password. The current password is not required.',
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  password?: string;

  @ApiPropertyOptional({
    enum: CRM_STAFF_ROLES,
    example: UserRole.MANAGER,
    description: 'CRM role. Only MANAGER or ADMIN.',
  })
  @IsOptional()
  @IsIn(CRM_STAFF_ROLES, { message: 'role must be MANAGER or ADMIN' })
  role?: UserRole.MANAGER | UserRole.ADMIN;
}
