import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPartnerCourtSplitPay1796700000000 implements MigrationInterface {
  name = 'AddPartnerCourtSplitPay1796700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "partner_requests" ADD COLUMN IF NOT EXISTS "court_role" character varying(30) NOT NULL DEFAULT 'FRONT_NET'`);
    await queryRunner.query(`ALTER TABLE "partner_requests" ADD COLUMN IF NOT EXISTS "split_status" character varying(30) NOT NULL DEFAULT 'NONE'`);
    await queryRunner.query(`ALTER TABLE "partner_requests" ADD COLUMN IF NOT EXISTS "entry_fee_total" integer NOT NULL DEFAULT 0`);
    await queryRunner.query(`ALTER TABLE "partner_requests" ADD COLUMN IF NOT EXISTS "sender_paid_amount" integer NOT NULL DEFAULT 0`);
    await queryRunner.query(`ALTER TABLE "partner_requests" ADD COLUMN IF NOT EXISTS "recipient_paid_amount" integer NOT NULL DEFAULT 0`);
    await queryRunner.query(`ALTER TABLE "partner_requests" ADD COLUMN IF NOT EXISTS "registration_id" uuid`);
    await queryRunner.query(`ALTER TABLE "partner_requests" ADD COLUMN IF NOT EXISTS "expires_at" TIMESTAMP WITH TIME ZONE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "partner_requests" DROP COLUMN IF EXISTS "expires_at"`);
    await queryRunner.query(`ALTER TABLE "partner_requests" DROP COLUMN IF EXISTS "registration_id"`);
    await queryRunner.query(`ALTER TABLE "partner_requests" DROP COLUMN IF EXISTS "recipient_paid_amount"`);
    await queryRunner.query(`ALTER TABLE "partner_requests" DROP COLUMN IF EXISTS "sender_paid_amount"`);
    await queryRunner.query(`ALTER TABLE "partner_requests" DROP COLUMN IF EXISTS "entry_fee_total"`);
    await queryRunner.query(`ALTER TABLE "partner_requests" DROP COLUMN IF EXISTS "split_status"`);
    await queryRunner.query(`ALTER TABLE "partner_requests" DROP COLUMN IF EXISTS "court_role"`);
  }
}
