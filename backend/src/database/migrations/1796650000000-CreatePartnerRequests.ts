import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePartnerRequests1796650000000 implements MigrationInterface {
  name = 'CreatePartnerRequests1796650000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "public"."partner_requests_status_enum" AS ENUM('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "partner_requests" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "sender_id" uuid NOT NULL,
        "recipient_id" uuid NOT NULL,
        "tournament_id" uuid,
        "category" character varying(100) NOT NULL DEFAULT 'Men''s Doubles',
        "message" character varying(300),
        "compatibility_score" integer NOT NULL DEFAULT 0,
        "ai_reason" character varying(255),
        "status" "public"."partner_requests_status_enum" NOT NULL DEFAULT 'PENDING',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_partner_requests" PRIMARY KEY ("id"),
        CONSTRAINT "FK_partner_req_sender" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_partner_req_recipient" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_partner_req_tournament" FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_pr_sender" ON "partner_requests" ("sender_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_pr_recipient" ON "partner_requests" ("recipient_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "partner_requests"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."partner_requests_status_enum"`);
  }
}
