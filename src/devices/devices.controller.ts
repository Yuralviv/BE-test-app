import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  HttpCode,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AdminAuthGuard } from '../auth/guards/admin-auth.guard';
import { CrmAuthGuard, CrmAuthRequest } from '../auth/guards/crm-auth.guard';
import {
  OptionalCrmAuthGuard,
  OptionalCrmAuthRequest,
} from '../auth/guards/optional-crm-auth.guard';
import { DeviceModelListResponseDto } from '../auth/dto/device-auth-response.dto';
import { DeviceMessagesService } from './device-messages.service';
import { DevicesService } from './devices.service';
import { CreateDeviceMessageDto } from './dto/create-device-message.dto';
import {
  DeviceMessageDataResponseDto,
  DeviceMessageDeletedDataResponseDto,
  DeviceMessageListDataResponseDto,
  DevicePendingMessageListDataResponseDto,
} from './dto/device-message-response.dto';
import { ResolveDeviceMessageDto } from './dto/resolve-device-message.dto';
import {
  DeviceDataResponseDto,
  DeviceTelemetryDataResponseDto,
} from './dto/device-response.dto';
import { DeviceBatteryTypeDataResponseDto } from './dto/device-battery-type-response.dto';
import { DeviceStolenDataResponseDto } from './dto/device-stolen-response.dto';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { UpdateDeviceBatteryTypeDto } from './dto/update-device-battery-type.dto';
import { UpdateDeviceStolenDto } from './dto/update-device-stolen.dto';
import { UpdateDeviceTelemetryDto } from './dto/update-device-telemetry.dto';

@ApiTags('devices')
@Controller('devices')
export class DevicesController {
  constructor(
    private readonly devicesService: DevicesService,
    private readonly deviceMessagesService: DeviceMessagesService,
  ) {}

  @Get()
  @ApiBearerAuth()
  @UseGuards(CrmAuthGuard)
  @ApiOperation({ summary: 'List all devices (CRM)' })
  @ApiOkResponse({
    description:
      'Device list wrapped as { data: Device[] } by response interceptor',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  findAll() {
    return this.devicesService.findAll();
  }

  @Post()
  @ApiOperation({
    summary: 'Register device (open, no auth — temporary for dev)',
    description:
      'Device self-registration without user or whitelist. Idempotent by imei. ' +
      'Optional geo starts the location path. Later pings append via PUT /devices/:imei.',
  })
  @ApiCreatedResponse({ type: DeviceDataResponseDto })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiNotFoundResponse({ description: 'Device model not found' })
  @ApiConflictResponse({ description: 'Device id conflict' })
  register(@Body() data: RegisterDeviceDto) {
    return this.devicesService.registerFromDevice(data);
  }

  @Post('models')
  @ApiOperation({ summary: 'List available Motocaddy device models' })
  @ApiOkResponse({ type: DeviceModelListResponseDto })
  listModels() {
    return this.devicesService.listModels();
  }

  @Get('models')
  @ApiOperation({
    summary: 'List available Motocaddy device models (GET alias)',
  })
  @ApiOkResponse({ type: DeviceModelListResponseDto })
  listModelsGet() {
    return this.devicesService.listModels();
  }

  @Get(':imei/stolen')
  @ApiOperation({
    summary: 'Get stolen lock status (device poll)',
    description:
      'Device should poll this and show a non-dismissible screen «Цей девайс вкрадений» when isStolen is true.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiOkResponse({ type: DeviceStolenDataResponseDto })
  @ApiNotFoundResponse({ description: 'Device not found' })
  getStolenStatus(@Param('imei') imei: string) {
    return this.devicesService.getStolenStatus(imei);
  }

  @Put(':imei/stolen')
  @ApiBearerAuth()
  @UseGuards(CrmAuthGuard)
  @ApiOperation({
    summary: 'Mark device as stolen / unlock (CRM)',
    description:
      'Admin toggle from device modal. true = lock device UI, false = clear stolen flag.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiOkResponse({ type: DeviceStolenDataResponseDto })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  @ApiForbiddenResponse({ description: 'CRM access required' })
  @ApiNotFoundResponse({ description: 'Device not found' })
  setStolenStatus(
    @Param('imei') imei: string,
    @Body() data: UpdateDeviceStolenDto,
  ) {
    return this.devicesService.setStolenStatus(imei, data.isStolen);
  }

  @Get(':imei/battery-type')
  @ApiOperation({
    summary: 'Get remote battery type (device poll)',
    description:
      'Device should poll this. If `pendingBatteryType` is set (26/28), apply it locally, ' +
      'then report the same value via PUT /devices/:imei so the pending flag clears.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiOkResponse({ type: DeviceBatteryTypeDataResponseDto })
  @ApiNotFoundResponse({ description: 'Device not found' })
  getBatteryType(@Param('imei') imei: string) {
    return this.devicesService.getBatteryTypeStatus(imei);
  }

  @Patch(':imei/battery-type')
  @ApiBearerAuth()
  @UseGuards(CrmAuthGuard)
  @ApiOperation({
    summary: 'Remotely set device battery type (CRM)',
    description:
      'Queues batteryType 26 or 28 for the device. Device polls GET /devices/:imei/battery-type ' +
      'and applies `pendingBatteryType` until it reports the same batteryType via telemetry.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiOkResponse({ type: DeviceDataResponseDto })
  @ApiBadRequestResponse({
    description: 'Validation failed (batteryType must be 26 or 28)',
  })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  @ApiForbiddenResponse({ description: 'CRM access required' })
  @ApiNotFoundResponse({ description: 'Device not found' })
  setBatteryType(
    @Param('imei') imei: string,
    @Body() data: UpdateDeviceBatteryTypeDto,
  ) {
    return this.devicesService.setPendingBatteryType(imei, data.batteryType);
  }

  @Post(':imei/messages')
  @ApiBearerAuth()
  @UseGuards(CrmAuthGuard)
  @ApiOperation({
    summary: 'Send a text message from the portal to the handle',
    description:
      'Stores any text for the handle. The handle picks it up from GET /devices/:imei/messages/pending ' +
      'or from `pendingMessages` on telemetry, then POSTs /devices/:imei/messages/:messageId/result.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiCreatedResponse({ type: DeviceMessageDataResponseDto })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  @ApiForbiddenResponse({ description: 'CRM access required' })
  @ApiNotFoundResponse({ description: 'Device not found' })
  createMessage(
    @Param('imei') imei: string,
    @Body() data: CreateDeviceMessageDto,
    @Req() req: CrmAuthRequest,
  ) {
    return this.deviceMessagesService.create(imei, data, req.user.id);
  }

  @Get(':imei/messages/pending')
  @ApiOperation({
    summary: 'List messages the handle has not shown yet',
    description:
      'Open device poll, same idea as stolen and battery type. Oldest undelivered message first. ' +
      'Each item has status `pending`. After the handle shows it, POST .../messages/:messageId/result.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiOkResponse({ type: DevicePendingMessageListDataResponseDto })
  @ApiNotFoundResponse({ description: 'Device not found' })
  listPendingMessages(@Param('imei') imei: string) {
    return this.deviceMessagesService.listPending(imei);
  }

  @Get(':imei/messages')
  @ApiBearerAuth()
  @UseGuards(OptionalCrmAuthGuard)
  @ApiOperation({
    summary: 'List messages for a handle',
    description:
      'With a CRM token: newest 100 messages, text, who sent it, and when. ' +
      'With no token: the same undelivered queue as GET /devices/:imei/messages/pending, so the handle can poll this path.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiOkResponse({ type: DeviceMessageListDataResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid CRM token' })
  @ApiForbiddenResponse({ description: 'CRM access required' })
  @ApiNotFoundResponse({ description: 'Device not found' })
  listMessages(
    @Param('imei') imei: string,
    @Req() req: OptionalCrmAuthRequest,
  ) {
    if (req.user) {
      return this.deviceMessagesService.list(imei);
    }

    return this.deviceMessagesService.listPending(imei);
  }

  @Post(':imei/messages/:messageId/result')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Handle reports that a message was shown',
    description:
      'Removes the message from the handle queue. Repeating the same call is safe. ' +
      'Body status is confirmed or failed. The portal history does not show this status.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiParam({ name: 'messageId', example: 12 })
  @ApiOkResponse({ type: DeviceMessageDataResponseDto })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiNotFoundResponse({ description: 'Device or message not found' })
  resolveMessage(
    @Param('imei') imei: string,
    @Param('messageId', ParseIntPipe) messageId: number,
    @Body() data: ResolveDeviceMessageDto,
  ) {
    return this.deviceMessagesService.markDelivered(imei, messageId, data);
  }

  @Delete(':imei/messages/:messageId')
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @ApiOperation({
    summary: 'Delete a message sent to a handle (admin)',
    description:
      'Admin-only. Removes the message so it no longer appears in history or on the handle.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiParam({ name: 'messageId', example: 12 })
  @ApiOkResponse({ type: DeviceMessageDeletedDataResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid message id' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid CRM token' })
  @ApiForbiddenResponse({ description: 'Admin access required' })
  @ApiNotFoundResponse({ description: 'Device or message not found' })
  removeMessage(
    @Param('imei') imei: string,
    @Param('messageId', ParseIntPipe) messageId: number,
  ) {
    return this.deviceMessagesService.remove(imei, messageId);
  }

  @Put(':imei')
  @ApiOperation({
    summary: 'Update device telemetry (open, no auth — temporary for dev)',
    description:
      'Appends geo to the location path and updates batteryType, batteryState (volts), firmwareVersion. ' +
      'Creates device by imei if missing. ' +
      'If `pendingBatteryType` is set, the device should apply it and report the new batteryType. ' +
      'Response includes `isStolen`, message history in `messages`, and undelivered texts in `pendingMessages`.',
  })
  @ApiParam({ name: 'imei', example: '869091030624950' })
  @ApiOkResponse({ type: DeviceTelemetryDataResponseDto })
  @ApiNotFoundResponse({ description: 'Device not found' })
  updateTelemetry(
    @Param('imei') imei: string,
    @Body() data: UpdateDeviceTelemetryDto,
  ) {
    return this.devicesService.updateTelemetry(imei, data);
  }
}
