import { MigrationInterface, QueryRunner } from 'typeorm';

export class OffersOnGelavuPlansOnly1796860000000 implements MigrationInterface {
  name = 'OffersOnGelavuPlansOnly1796860000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "pricing_offers" ADD COLUMN IF NOT EXISTS "product" character varying(30) NOT NULL DEFAULT 'HOST_STUDIO'`,
    );
    await queryRunner.query(`
      UPDATE "pricing_offers"
      SET
        "product" = 'HOST_STUDIO',
        "scope" = 'PLATFORM',
        "tournament_id" = NULL,
        "discount_type" = 'FLAT',
        "discount_value" = 200,
        "badge_label" = 'HOST STUDIO ₹200 OFF',
        "name" = 'Festive Host Studio relief',
        "internal_note" = 'Offer applies only to Gelavu Host Studio. Player convenience fees stay full.'
      WHERE "name" = 'Festive player fee relief'
         OR "discount_type" IN ('FLAT_PLATFORM', 'PERCENT_PLATFORM', 'WAIVE_PLATFORM', 'FLAT_ENTRY', 'PERCENT_ENTRY')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "pricing_offers" DROP COLUMN IF EXISTS "product"`,
    );
  }
}
