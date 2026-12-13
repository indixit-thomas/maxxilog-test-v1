CREATE TABLE "document_chunks" (
	"name" text NOT NULL,
	"idx" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "document_chunks_name_idx_pk" PRIMARY KEY("name","idx")
);
