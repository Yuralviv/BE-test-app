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
import { DeviceMessageStatus } from '../enums/device-message-status.enum';
import { Device } from './device.entity';
import { User } from './user.entity';

@Entity('DeviceMessage')
@Index(['deviceId', 'status'])
@Index(['deviceId', 'issuedAt'])
export class DeviceMessage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'deviceId' })
  deviceId: number;

  @ManyToOne(() => Device, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'deviceId' })
  device: Device;

  @Column({ type: 'text' })
  text: string;

  @Column({
    type: 'enum',
    enum: DeviceMessageStatus,
    enumName: 'DeviceMessageStatus',
    default: DeviceMessageStatus.PENDING,
  })
  status: DeviceMessageStatus;

  @Column({ name: 'issuedById', type: 'varchar', nullable: true })
  issuedById: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'issuedById' })
  issuedBy: User | null;

  @Column({ name: 'issuedByEmail' })
  issuedByEmail: string;

  @Column({ name: 'issuedByName' })
  issuedByName: string;

  @Column({ name: 'issuedAt', type: 'timestamp' })
  issuedAt: Date;

  @Column({ name: 'resolvedAt', type: 'timestamp', nullable: true })
  resolvedAt: Date | null;

  @Column({ name: 'failureReason', type: 'text', nullable: true })
  failureReason: string | null;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
