import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AdminsService } from './admins.service';
import {
  AdminActionResponseDto,
  AdminListResponseDto,
  AdminUserDto,
} from './dto/admin-response.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { AdminAuthGuard } from 'src/auth/guards/admin-auth.guard';
import { CrmAuthRequest } from 'src/auth/guards/crm-auth.guard';

@ApiTags('admins')
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admins')
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Get('all')
  @ApiOperation({
    summary: 'List all CRM staff (managers and admins)',
    description: 'Admin-only. Returns users with role MANAGER or ADMIN.',
  })
  @ApiOkResponse({ type: AdminListResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  @ApiForbiddenResponse({ description: 'Admin access required' })
  findAll() {
    return this.adminsService.findAll();
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a CRM user',
    description:
      'Admin-only. Changes email, first name, last name, password, and/or role (MANAGER or ADMIN) for another CRM user. The current password is not required.',
  })
  @ApiParam({ name: 'id', example: 'cmrcsna8b0000n260eudnhsez' })
  @ApiOkResponse({ type: AdminUserDto })
  @ApiBadRequestResponse({
    description: 'Validation failed or no fields to update',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  @ApiForbiddenResponse({
    description: 'Admin access required, or this is the last admin',
  })
  @ApiNotFoundResponse({ description: 'CRM user not found' })
  @ApiConflictResponse({ description: 'Email already in use' })
  update(@Param('id') id: string, @Body() data: UpdateAdminDto) {
    return this.adminsService.update(id, data);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a CRM user account',
    description:
      'Admin-only. Deletes a MANAGER or ADMIN account. You cannot delete your own account or the last admin.',
  })
  @ApiParam({ name: 'id', example: 'cmrcsna8b0000n260eudnhsez' })
  @ApiOkResponse({ type: AdminActionResponseDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  @ApiForbiddenResponse({
    description: 'Admin access required, own account, or the last admin',
  })
  @ApiNotFoundResponse({ description: 'CRM user not found' })
  remove(@Param('id') id: string, @Req() req: CrmAuthRequest) {
    return this.adminsService.remove(id, req.user.id);
  }
}
