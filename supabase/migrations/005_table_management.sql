-- Add merged_group column for table merging
ALTER TABLE tables ADD COLUMN merged_group text;
CREATE INDEX idx_tables_merged_group ON tables(merged_group) WHERE merged_group IS NOT NULL;
