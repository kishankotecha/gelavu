
import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateUserAuth1796550000000
  implements MigrationInterface
{
  name = 'UpdateUserAuth1796550000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Remove phone OTP verification timestamp
    await queryRunner.query(`
      ALTER TABLE "users"
      DROP COLUMN IF EXISTS "phone_verified_at"
    `);

    // Keep phone for contact information

    // Add password authentication
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "password_hash" varchar(255)
    `);

    // Keep email nullable temporarily for existing OTP users
    // Existing partial unique email index remains in place

    // Remove OTP authentication
    await queryRunner.query(`
      DROP TABLE IF EXISTS "auth_otps"
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Restore phone verification timestamp
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "phone_verified_at" timestamptz
    `);

    // Restore OTP table structure
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "auth_otps" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "phone" varchar(20) NOT NULL,
        "otp_hash" varchar(255) NOT NULL,
        "purpose" varchar(20) NOT NULL DEFAULT 'LOGIN',
        "attempt_count" integer NOT NULL DEFAULT 0,
        "is_used" boolean NOT NULL DEFAULT false,
        "expires_at" timestamptz NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_d7c7167e3b84ded51d0f780e24"
      ON "auth_otps" ("phone")
    `);

    await queryRunner.query(`
      ALTER TABLE "users"
      DROP COLUMN IF EXISTS "password_hash"
    `);
  }
}
