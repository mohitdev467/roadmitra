import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { AppBaseEntity } from '../../../common/entities/base.entity';
import { Role } from '../../../common/enums';
import { User } from '../../users/entities/user.entity';

/** In-app chat between customer and mechanic — keeps phone numbers private. */
@Entity('booking_messages')
@Index(['bookingId', 'createdAt'])
export class BookingMessage extends AppBaseEntity {
  @Column({ type: 'uuid' })
  bookingId: string;

  @Column({ type: 'uuid' })
  senderId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'senderId' })
  sender: User;

  @Column({ type: 'enum', enum: Role })
  senderRole: Role;

  @Column({ type: 'varchar', length: 1000 })
  body: string;
}
