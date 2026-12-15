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
import { Device } from './device.entity';
import { User } from './user.entity';

@Entity('DeviceMessage')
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

  /** Set when the handle reports the message was shown. Null means still waiting on the device. */
  @Column({ name: 'deliveredAt', type: 'timestamp', nullable: true })
  deliveredAt: Date | null;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
