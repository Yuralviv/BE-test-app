import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DeviceMessagesService } from './device-messages.service';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';

@Module({
  imports: [AuthModule],
  controllers: [DevicesController],
  providers: [DevicesService, DeviceMessagesService],
})
export class DevicesModule {}
