import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPlayerSkillRatings1796750000000 implements MigrationInterface {
  name = 'AddPlayerSkillRatings1796750000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "player_profiles" ADD COLUMN IF NOT EXISTS "host_skill_avg" numeric(3,2)`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" ADD COLUMN IF NOT EXISTS "host_skill_count" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" ADD COLUMN IF NOT EXISTS "partner_skill_avg" numeric(3,2)`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" ADD COLUMN IF NOT EXISTS "partner_skill_count" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" ADD COLUMN IF NOT EXISTS "genuine_skill_score" numeric(3,2)`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" ADD COLUMN IF NOT EXISTS "genuine_skill_source" character varying(20) NOT NULL DEFAULT 'SELF'`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "player_skill_ratings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tournament_id" uuid NOT NULL,
        "rater_user_id" uuid NOT NULL,
        "subject_user_id" uuid NOT NULL,
        "partner_user_id" uuid,
        "source" character varying(20) NOT NULL,
        "skill_score" numeric(3,1) NOT NULL,
        "pair_score" numeric(3,1),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_player_skill_ratings" PRIMARY KEY ("id"),
        CONSTRAINT "uq_skill_rating_once" UNIQUE ("tournament_id", "rater_user_id", "subject_user_id", "source"),
        CONSTRAINT "chk_skill_score_range" CHECK ("skill_score" >= 1 AND "skill_score" <= 5)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_skill_ratings_tournament" ON "player_skill_ratings" ("tournament_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_skill_ratings_rater" ON "player_skill_ratings" ("rater_user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_skill_ratings_subject" ON "player_skill_ratings" ("subject_user_id")`,
    );
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "player_skill_ratings"
        ADD CONSTRAINT "FK_skill_ratings_tournament"
        FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "player_skill_ratings"
        ADD CONSTRAINT "FK_skill_ratings_rater"
        FOREIGN KEY ("rater_user_id") REFERENCES "users"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "player_skill_ratings"
        ADD CONSTRAINT "FK_skill_ratings_subject"
        FOREIGN KEY ("subject_user_id") REFERENCES "users"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "player_skill_ratings"`);
    await queryRunner.query(
      `ALTER TABLE "player_profiles" DROP COLUMN IF EXISTS "genuine_skill_source"`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" DROP COLUMN IF EXISTS "genuine_skill_score"`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" DROP COLUMN IF EXISTS "partner_skill_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" DROP COLUMN IF EXISTS "partner_skill_avg"`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" DROP COLUMN IF EXISTS "host_skill_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "player_profiles" DROP COLUMN IF EXISTS "host_skill_avg"`,
    );
  }
}
