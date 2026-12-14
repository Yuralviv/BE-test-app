import { Geo } from '../../customers/data/mock-customers';
import { DeviceOs } from '../enums/device-os.enum';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DeviceModel } from './device-model.entity';
import { User } from './user.entity';

@Entity('Device')
@Index(['idDevice', 'deviceModelId'], { unique: true })
export class Device {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'idDevice' })
  idDevice: string;

  @Column({ name: 'deviceModelId' })
  deviceModelId: number;

  @ManyToOne(() => DeviceModel, (model) => model.devices)
  @JoinColumn({ name: 'deviceModelId' })
  deviceModelRef: DeviceModel;

  @Column({ name: 'userId', type: 'varchar', nullable: true })
  userId: string | null;

  @ManyToOne(() => User, (user) => user.devices, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'userId' })
  user: User | null;

  @Column({ type: 'varchar', nullable: true })
  iccid: string | null;

  @Column({ type: 'varchar', unique: true, nullable: true })
  imei: string | null;

  @Column({ name: 'batteryType', default: 'Lithium' })
  batteryType: string;

  /** Current battery voltage in volts, reported via telemetry. */
  @Column({
    name: 'batteryState',
    type: 'double precision',
    default: 0,
  })
  batteryState: number;

  /** Admin-requested battery type (26/28). Cleared when device reports the same value. */
  @Column({ name: 'pendingBatteryType', type: 'varchar', nullable: true })
  pendingBatteryType: string | null;

  /** When true, device must show a non-dismissible stolen lock screen. */
  @Column({ name: 'isStolen', default: false })
  isStolen: boolean;

  @Column({
    type: 'enum',
    enum: DeviceOs,
    enumName: 'DeviceOs',
    default: DeviceOs.ANDROID,
  })
  os: DeviceOs;

  @Column({ name: 'firmwareVersion', default: '0.0.0' })
  firmwareVersion: string;

  /** Location path, oldest point first. Each telemetry ping appends one point. */
  @Column({ type: 'jsonb', default: () => `'[]'` })
  geo: Geo[];

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
