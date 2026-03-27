import { Exclude } from 'class-transformer';
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  CreateDateColumn,
  Index,
  Generated,
  BeforeInsert,
  VersionColumn,
} from 'typeorm';

export type ReferralEntry = {
  code: string;
  created_at: string; // ISO
  used_by?: string | null; // user_id of redeemer
  used_at?: string | null; // ISO
};

@Entity('users')
@Index('idx_users_accountant_active', ['is_accountant', 'is_active'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Generated('increment')
  serial_id: number;

  @Column({ nullable: true, length: 100 })
  email: string;

  @Column({ nullable: true, length: 100 })
  expen6_email: string;

  @Column({ nullable: true, length: 100 })
  unique_id: string;

  @Column({ nullable: true, length: 20 })
  phone_number: string;

  @Column({ nullable: true, length: 4 })
  country_code: string;

  @Column({ type: 'uuid', nullable: true })
  country_id: string;

  @Column({ type: 'uuid', nullable: true })
  plan_id: string;

  @Column({ default: false })
  is_payment_plan_set: boolean;

  @Column({ type: 'timestamp', nullable: true })
  plan_activated_date: Date;

  @Column({ type: 'timestamp', nullable: true })
  current_plan_activated_date: Date;

  @Column({ type: 'timestamp', nullable: true })
  current_plan_expire_date: Date;

  @Column({ nullable: true, length: 4 })
  dial_code: string;

  @Column({ default: false })
  is_accountant_referral_code_used: boolean;

  @Column({ type: 'uuid', nullable: true })
  refferal_code_activated_accountant_id: string;

  @Column({ default: false })
  is_my_referral_code_redeemed: boolean;

  @Column({ type: 'varchar', length: 6, nullable: true, unique: true })
  referral_code: string | null;

  @Column({ type: 'varchar', length: 6, nullable: true })
  activated_referral_code: string | null;

  // History of all codes (active = entry with no used_by)
  @Column({ type: 'jsonb', default: [] })
  referral_codes: Array<{
    code: string;
    created_at: string;
    used_by?: string | null;
    used_by_name?: string | null;
    used_by_email?: string | null;
    used_at?: string | null;
  }>;

  @Column({ type: 'jsonb', default: [] })
  activated_referral_codes: Array<{
    code: string;
    activated_at: string;
    owned_by?: string | null;
    type?: string | null;
  }>;

  @Column({ type: 'jsonb', default: [] })
  accountant_referral_used_by: Array<{
    code: string;
    activated_at: string;
    used_by?: string | null;
    owned_by?: string | null;
    type?: string | null;
  }>;

  @Column({ default: false })
  has_subscribed_before: boolean;

  @Column({ default: false })
  is_email_verified: boolean;

  @Column({ default: false })
  is_phone_number_verified: boolean;

  @Column({ default: false })
  is_account_verified: boolean;

  @Column({ default: false })
  is_profile_completed: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  full_name: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  user_name: string;

  @Exclude()
  @Column({ type: 'varchar', length: 255, nullable: true })
  latest_password: string;

  @Exclude()
  @Column({ type: 'varchar', length: 255, nullable: true })
  last_password: string;

  @Exclude()
  @Column({ type: 'timestamp', nullable: true })
  latest_password_created_at: Date;

  @Exclude()
  @Column({ type: 'varchar', length: 6, nullable: true })
  latest_otp: string;

  @Exclude()
  @Column({ type: 'varchar', length: 15, nullable: true })
  latest_otp_reference: string;

  @Exclude()
  @Column({ type: 'timestamp', nullable: true })
  latest_otp_created_at: Date;

  @Column({ type: 'int', default: 1 }) // 1: app, 2: Google, 3: Apple 4:No Register
  sign_up_via: number;

  @Column({ type: 'int', default: 1 }) // 1: user, 2: accountant
  is_accountant: number;

  @Column({ type: 'boolean', default: false })
  is_influencer: boolean;

  @Column({ type: 'boolean', default: false })
  is_corporate_owner: boolean;

  @Column({ type: 'boolean', default: false })
  is_corporate_admin: boolean;

  @Column({ type: 'boolean', default: false })
  is_corporate_user: boolean;

  @Column({ type: 'boolean', default: false })
  is_new_user: boolean;

  @Column({ type: 'boolean', default: true })
  is_auto_accept: boolean;

  @Column({ type: 'uuid', nullable: true })
  corporate_company_id: string | null;

  @Column({ nullable: true, length: 255 })
  apple_id: string;

  @Column({ nullable: true, length: 255 })
  google_id: string;

  @Column({ nullable: true, length: 255 })
  push_id: string;

  @Column({ type: 'int', default: 0 })
  currenct_client_count: number;

  @Exclude()
  @Column({ type: 'varchar', nullable: true, length: 255 })
  token: string | null;

  @Column({ type: 'numeric', default: 0 })
  cloud_storage_gb: string;

  @Column({ nullable: true, length: 255 })
  audit_firm_name: string;

  @Column({ nullable: true, length: 255 })
  device_id: string;

  @Column({ nullable: true, length: 45 })
  ip_address: string;

  @Column({ type: 'timestamp', nullable: true })
  last_login_at: Date;

  @Column({ default: false })
  is_pro_user: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  product_id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  purchased_id: string;

  @Column({ nullable: true })
  theme_color_id: string;

  @Column({ nullable: true })
  currency_id: string;

  @Column({ nullable: true })
  profile_picture_url: string;

  @Column({ type: 'uuid', nullable: true })
  group_id: string | null;

  @Column({
    type: 'uuid',
    nullable: true,
    comment: 'RBAC role assigned to this user.',
  })
  role_id: string | null;

  @Column({ default: false })
  is_first_workzone_created: boolean;

  @Column({ default: true })
  is_active: boolean;

  @Column({ default: false })
  is_disabled: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
