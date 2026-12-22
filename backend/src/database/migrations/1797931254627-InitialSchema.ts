import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1797931254627 implements MigrationInterface {
    name = 'InitialSchema1797931254627'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('SUPER_ADMIN', 'GARAGE_OWNER', 'MECHANIC', 'CUSTOMER')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying(120) NOT NULL, "email" character varying(160) NOT NULL, "phone" character varying(15), "passwordHash" character varying NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'CUSTOMER', "isActive" boolean NOT NULL DEFAULT true, "isEmailVerified" boolean NOT NULL DEFAULT false, "avatarUrl" character varying, "refreshTokenHash" character varying, "emailVerifyToken" character varying, "resetPasswordToken" character varying, "resetPasswordExpires" TIMESTAMP WITH TIME ZONE, "lastLoginAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_a000cca60bcf04454e72769949" ON "users" ("phone") `);
        await queryRunner.query(`CREATE INDEX "IDX_ace513fa30d485cfd25c11a9e4" ON "users" ("role") `);
        await queryRunner.query(`CREATE TYPE "public"."pricing_configs_vehicletype_enum" AS ENUM('BIKE', 'CAR', 'AUTO', 'TRUCK')`);
        await queryRunner.query(`CREATE TABLE "pricing_configs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "vehicleType" "public"."pricing_configs_vehicletype_enum" NOT NULL, "visitFee" numeric(10,2) NOT NULL, "freeKm" numeric(6,2) NOT NULL DEFAULT '3', "perKmCharge" numeric(10,2) NOT NULL, "nightSurchargePercent" numeric(5,2) NOT NULL DEFAULT '0', "commissionPercent" numeric(5,2) NOT NULL, "platformFee" numeric(10,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_68f45b3c5c0404cfa95eada68f2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_fb05b66fdad8ff496855ca8fe3" ON "pricing_configs" ("vehicleType") `);
        await queryRunner.query(`CREATE TABLE "garages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying(150) NOT NULL, "ownerId" uuid NOT NULL, "description" text, "phone" character varying(15) NOT NULL, "address" character varying(300) NOT NULL, "city" character varying(80) NOT NULL, "latitude" double precision NOT NULL, "longitude" double precision NOT NULL, "vehicleTypes" text NOT NULL, "gstNumber" character varying(20), "isVerified" boolean NOT NULL DEFAULT false, "isActive" boolean NOT NULL DEFAULT true, "walletBalance" numeric(12,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_5aab32f702d77c87b2555553919" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e5989c0cb1122109ee328b6e6b" ON "garages" ("ownerId") `);
        await queryRunner.query(`CREATE INDEX "IDX_9158ab71076af548d55775f2cf" ON "garages" ("latitude", "longitude") `);
        await queryRunner.query(`CREATE TYPE "public"."mechanic_profiles_kycstatus_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED')`);
        await queryRunner.query(`CREATE TABLE "mechanic_profiles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" uuid NOT NULL, "garageId" uuid, "vehicleTypes" text NOT NULL, "skills" text, "experienceYears" integer NOT NULL DEFAULT '0', "bio" text, "isOnline" boolean NOT NULL DEFAULT false, "isAvailable" boolean NOT NULL DEFAULT true, "latitude" double precision, "longitude" double precision, "lastLocationAt" TIMESTAMP WITH TIME ZONE, "kycStatus" "public"."mechanic_profiles_kycstatus_enum" NOT NULL DEFAULT 'PENDING', "aadhaarLast4" character varying(4), "drivingLicenseNo" character varying(30), "rating" numeric(3,2) NOT NULL DEFAULT '0', "ratingCount" integer NOT NULL DEFAULT '0', "totalJobs" integer NOT NULL DEFAULT '0', "walletBalance" numeric(12,2) NOT NULL DEFAULT '0', CONSTRAINT "REL_7f60296aa5ec7f1429bafe1ddf" UNIQUE ("userId"), CONSTRAINT "PK_e4f12bf6d2a540ac77a6d81d4e2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_7f60296aa5ec7f1429bafe1ddf" ON "mechanic_profiles" ("userId") `);
        await queryRunner.query(`CREATE INDEX "IDX_e75b10010156c36de3395f4c67" ON "mechanic_profiles" ("garageId") `);
        await queryRunner.query(`CREATE INDEX "IDX_12e537764f6cccaa2a1fa70dae" ON "mechanic_profiles" ("latitude", "longitude") `);
        await queryRunner.query(`CREATE INDEX "IDX_f3bdc7ec0e873a4d522b2e1f86" ON "mechanic_profiles" ("isOnline", "isAvailable", "kycStatus") `);
        await queryRunner.query(`CREATE TYPE "public"."service_items_vehicletype_enum" AS ENUM('BIKE', 'CAR', 'AUTO', 'TRUCK')`);
        await queryRunner.query(`CREATE TABLE "service_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying(120) NOT NULL, "description" text, "vehicleType" "public"."service_items_vehicletype_enum" NOT NULL, "category" character varying(40) NOT NULL, "basePrice" numeric(10,2) NOT NULL, "estimatedMinutes" integer NOT NULL DEFAULT '30', "isActive" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_7383c18e3c8e4956860b117728a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_87e7670426e55f075dea03c50c" ON "service_items" ("vehicleType", "isActive") `);
        await queryRunner.query(`CREATE TYPE "public"."bookings_vehicletype_enum" AS ENUM('BIKE', 'CAR', 'AUTO', 'TRUCK')`);
        await queryRunner.query(`CREATE TYPE "public"."bookings_status_enum" AS ENUM('SEARCHING', 'ACCEPTED', 'ARRIVED', 'QUOTED', 'IN_PROGRESS', 'COMPLETED', 'PAID', 'CANCELLED')`);
        await queryRunner.query(`CREATE TYPE "public"."bookings_paymentmethod_enum" AS ENUM('ONLINE', 'CASH')`);
        await queryRunner.query(`CREATE TABLE "bookings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "code" character varying(16) NOT NULL, "customerId" uuid NOT NULL, "mechanicId" uuid, "preferredMechanicId" uuid, "garageId" uuid, "serviceItemId" uuid, "vehicleType" "public"."bookings_vehicletype_enum" NOT NULL, "vehicleNumber" character varying(20), "vehicleModel" character varying(80), "issueDescription" text NOT NULL, "latitude" double precision NOT NULL, "longitude" double precision NOT NULL, "address" character varying(300) NOT NULL, "status" "public"."bookings_status_enum" NOT NULL DEFAULT 'SEARCHING', "otp" character varying(6) NOT NULL, "distanceKm" numeric(8,2), "visitFee" numeric(10,2) NOT NULL DEFAULT '0', "platformFee" numeric(10,2) NOT NULL DEFAULT '0', "commissionPercent" numeric(5,2) NOT NULL DEFAULT '0', "estimatedTotal" numeric(10,2) NOT NULL DEFAULT '0', "quoteItems" jsonb, "quoteAmount" numeric(10,2) NOT NULL DEFAULT '0', "totalAmount" numeric(10,2) NOT NULL DEFAULT '0', "commissionAmount" numeric(10,2) NOT NULL DEFAULT '0', "partnerEarning" numeric(10,2) NOT NULL DEFAULT '0', "paymentMethod" "public"."bookings_paymentmethod_enum", "timeline" jsonb NOT NULL DEFAULT '[]', "acceptedAt" TIMESTAMP WITH TIME ZONE, "completedAt" TIMESTAMP WITH TIME ZONE, "cancelReason" character varying(300), "rating" integer, "review" text, CONSTRAINT "PK_bee6805982cc1e248e94ce94957" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_9add00bfd42ae2bbe830bab9aa" ON "bookings" ("code") `);
        await queryRunner.query(`CREATE INDEX "IDX_67b9cd20f987fc6dc70f7cd283" ON "bookings" ("customerId") `);
        await queryRunner.query(`CREATE INDEX "IDX_ef7c0fb564ecc989dfaddb91bb" ON "bookings" ("mechanicId") `);
        await queryRunner.query(`CREATE INDEX "IDX_aefa44ebb41cd1b1c0bca8b5bd" ON "bookings" ("garageId") `);
        await queryRunner.query(`CREATE INDEX "IDX_e322e36df87aac6397a6df1441" ON "bookings" ("latitude", "longitude") `);
        await queryRunner.query(`CREATE INDEX "IDX_c90bbb4624b45e0ca5df89a355" ON "bookings" ("status", "createdAt") `);
        await queryRunner.query(`CREATE TYPE "public"."payments_method_enum" AS ENUM('ONLINE', 'CASH')`);
        await queryRunner.query(`CREATE TYPE "public"."payments_status_enum" AS ENUM('CREATED', 'SUCCESS', 'FAILED')`);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "bookingId" uuid NOT NULL, "amount" numeric(10,2) NOT NULL, "method" "public"."payments_method_enum" NOT NULL, "status" "public"."payments_status_enum" NOT NULL DEFAULT 'CREATED', "gatewayOrderId" character varying(80), "gatewayPaymentId" character varying(80), "commissionAmount" numeric(10,2) NOT NULL DEFAULT '0', "partnerAmount" numeric(10,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1ead3dc5d71db0ea822706e389" ON "payments" ("bookingId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_cd19dcf01dffc25c7a84acbb40" ON "payments" ("gatewayOrderId") `);
        await queryRunner.query(`ALTER TABLE "garages" ADD CONSTRAINT "FK_e5989c0cb1122109ee328b6e6b7" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "mechanic_profiles" ADD CONSTRAINT "FK_7f60296aa5ec7f1429bafe1ddfe" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "mechanic_profiles" ADD CONSTRAINT "FK_e75b10010156c36de3395f4c678" FOREIGN KEY ("garageId") REFERENCES "garages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_67b9cd20f987fc6dc70f7cd283f" FOREIGN KEY ("customerId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_ef7c0fb564ecc989dfaddb91bbe" FOREIGN KEY ("mechanicId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_aefa44ebb41cd1b1c0bca8b5bda" FOREIGN KEY ("garageId") REFERENCES "garages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_40cc00ea74b2d42e39700170504" FOREIGN KEY ("serviceItemId") REFERENCES "service_items"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_1ead3dc5d71db0ea822706e389d" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_1ead3dc5d71db0ea822706e389d"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_40cc00ea74b2d42e39700170504"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_aefa44ebb41cd1b1c0bca8b5bda"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_ef7c0fb564ecc989dfaddb91bbe"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_67b9cd20f987fc6dc70f7cd283f"`);
        await queryRunner.query(`ALTER TABLE "mechanic_profiles" DROP CONSTRAINT "FK_e75b10010156c36de3395f4c678"`);
        await queryRunner.query(`ALTER TABLE "mechanic_profiles" DROP CONSTRAINT "FK_7f60296aa5ec7f1429bafe1ddfe"`);
        await queryRunner.query(`ALTER TABLE "garages" DROP CONSTRAINT "FK_e5989c0cb1122109ee328b6e6b7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_cd19dcf01dffc25c7a84acbb40"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1ead3dc5d71db0ea822706e389"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_method_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c90bbb4624b45e0ca5df89a355"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e322e36df87aac6397a6df1441"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_aefa44ebb41cd1b1c0bca8b5bd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ef7c0fb564ecc989dfaddb91bb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_67b9cd20f987fc6dc70f7cd283"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9add00bfd42ae2bbe830bab9aa"`);
        await queryRunner.query(`DROP TABLE "bookings"`);
        await queryRunner.query(`DROP TYPE "public"."bookings_paymentmethod_enum"`);
        await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."bookings_vehicletype_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_87e7670426e55f075dea03c50c"`);
        await queryRunner.query(`DROP TABLE "service_items"`);
        await queryRunner.query(`DROP TYPE "public"."service_items_vehicletype_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f3bdc7ec0e873a4d522b2e1f86"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_12e537764f6cccaa2a1fa70dae"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e75b10010156c36de3395f4c67"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7f60296aa5ec7f1429bafe1ddf"`);
        await queryRunner.query(`DROP TABLE "mechanic_profiles"`);
        await queryRunner.query(`DROP TYPE "public"."mechanic_profiles_kycstatus_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9158ab71076af548d55775f2cf"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e5989c0cb1122109ee328b6e6b"`);
        await queryRunner.query(`DROP TABLE "garages"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fb05b66fdad8ff496855ca8fe3"`);
        await queryRunner.query(`DROP TABLE "pricing_configs"`);
        await queryRunner.query(`DROP TYPE "public"."pricing_configs_vehicletype_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ace513fa30d485cfd25c11a9e4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a000cca60bcf04454e72769949"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_97672ac88f789774dd47f7c8be"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    }

}
