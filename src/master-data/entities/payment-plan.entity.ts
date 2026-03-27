import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'payment_plans' })
export class PaymentPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, nullable: false })
  name: string; // e.g. Free, Pro, Max

  @Column({ type: 'boolean', default: true, nullable: false })
  is_active: boolean;
}
