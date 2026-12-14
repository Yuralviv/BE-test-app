-- Store location as a path (array of points) so the full route can be drawn.
UPDATE "Device"
SET "geo" = CASE
  WHEN jsonb_typeof("geo") = 'array' THEN "geo"
  WHEN "geo" IS NULL OR "geo" = '{"lat":0,"lng":0}'::jsonb THEN '[]'::jsonb
  ELSE jsonb_build_array("geo")
END;

ALTER TABLE "Device" ALTER COLUMN "geo" SET DEFAULT '[]'::jsonb;
