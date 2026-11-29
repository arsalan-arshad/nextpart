CREATE TABLE "admin_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"password_hash" text NOT NULL,
	"env_hash_at_change" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
