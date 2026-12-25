CREATE TABLE `submission_history` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`language` text NOT NULL,
	`status` text NOT NULL,
	`score` integer NOT NULL,
	`passed` integer NOT NULL,
	`total` integer NOT NULL,
	`submitted_at` text NOT NULL
);

CREATE TABLE `ai_usage` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`usage_date` text NOT NULL,
	`used` integer NOT NULL
);

CREATE INDEX `submission_history_user_idx` ON `submission_history` (`user_id`, `submitted_at`);
CREATE UNIQUE INDEX `ai_usage_user_date_idx` ON `ai_usage` (`user_id`, `usage_date`);
