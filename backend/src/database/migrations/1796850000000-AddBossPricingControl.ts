import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBossPricingControl1796850000000 implements MigrationInterface {
  name = 'AddBossPricingControl1796850000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tournaments" ADD COLUMN IF NOT EXISTS "player_fee_override" numeric(10,2)`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "pricing_settings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" character varying(40) NOT NULL DEFAULT 'DEFAULT',
        "band1_max_entry" integer NOT NULL DEFAULT 500,
        "band1_fee" numeric(10,2) NOT NULL DEFAULT 39,
        "band2_max_entry" integer NOT NULL DEFAULT 1500,
        "band2_fee" numeric(10,2) NOT NULL DEFAULT 59,
        "band3_fee" numeric(10,2) NOT NULL DEFAULT 79,
        "host_studio_fee" numeric(10,2) NOT NULL DEFAULT 999,
        "private_room_pass" numeric(10,2) NOT NULL DEFAULT 1499,
        "featured_listing" numeric(10,2) NOT NULL DEFAULT 1499,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_pricing_settings_code" UNIQUE ("code"),
        CONSTRAINT "PK_pricing_settings" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      INSERT INTO "pricing_settings" ("code")
      SELECT 'DEFAULT'
      WHERE NOT EXISTS (SELECT 1 FROM "pricing_settings" WHERE "code" = 'DEFAULT')
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "pricing_offers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(120) NOT NULL,
        "badge_label" character varying(40) NOT NULL,
        "badge_tone" character varying(20) NOT NULL DEFAULT 'CORAL',
        "scope" character varying(20) NOT NULL DEFAULT 'TOURNAMENT',
        "tournament_id" uuid,
        "discount_type" character varying(30) NOT NULL DEFAULT 'FLAT_PLATFORM',
        "discount_value" numeric(10,2) NOT NULL DEFAULT 0,
        "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "ends_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'DRAFT',
        "internal_note" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_pricing_offers" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "player_price_exceptions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tournament_id" uuid NOT NULL,
        "player_user_id" uuid,
        "player_email" character varying(160),
        "exception_type" character varying(30) NOT NULL DEFAULT 'WAIVE_PLATFORM_FEE',
        "amount" numeric(10,2) NOT NULL DEFAULT 0,
        "reason" text NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_player_price_exceptions" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      INSERT INTO "pricing_offers" (
        "name", "badge_label", "badge_tone", "scope", "tournament_id",
        "discount_type", "discount_value", "starts_at", "ends_at", "status", "internal_note"
      )
      SELECT
        'Festive player fee relief',
        'FESTIVE ₹20 OFF',
        'CORAL',
        'TOURNAMENT',
        t.id,
        'FLAT_PLATFORM',
        20,
        NOW() - INTERVAL '1 day',
        NOW() + INTERVAL '10 days',
        'LIVE',
        'Demo offer for Boss pricing control.'
      FROM "tournaments" t
      WHERE t.slug = 'bengaluru-grand-slam-2026'
        AND NOT EXISTS (
          SELECT 1 FROM "pricing_offers" o WHERE o.name = 'Festive player fee relief'
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "player_price_exceptions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "pricing_offers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "pricing_settings"`);
    await queryRunner.query(
      `ALTER TABLE "tournaments" DROP COLUMN IF EXISTS "player_fee_override"`,
    );
  }
}
