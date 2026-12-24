import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTournamentCommercialMode1796800000000
  implements MigrationInterface
{
  name = 'AddTournamentCommercialMode1796800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tournaments" ADD COLUMN IF NOT EXISTS "commercial_mode" character varying(20) NOT NULL DEFAULT 'PUBLIC_CIRCUIT'`,
    );
    await queryRunner.query(
      `ALTER TABLE "tournaments" ADD COLUMN IF NOT EXISTS "room_pass_paid" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "tournaments" ADD COLUMN IF NOT EXISTS "room_pass_payment_id" character varying(80)`,
    );
    await queryRunner.query(
      `ALTER TABLE "tournaments" ADD COLUMN IF NOT EXISTS "room_pass_paid_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(`
      UPDATE "tournaments"
      SET "commercial_mode" = 'PRIVATE_ROOM',
          "room_pass_paid" = false,
          "room_pass_payment_id" = NULL,
          "room_pass_paid_at" = NULL
      WHERE "slug" = 'weekend-corporate-smash-2026'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tournaments" DROP COLUMN IF EXISTS "room_pass_paid_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tournaments" DROP COLUMN IF EXISTS "room_pass_payment_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tournaments" DROP COLUMN IF EXISTS "room_pass_paid"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tournaments" DROP COLUMN IF EXISTS "commercial_mode"`,
    );
  }
}
