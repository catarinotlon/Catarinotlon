ALTER TABLE `payments` ADD `revert_reason` text;--> statement-breakpoint
ALTER TABLE `payments` ADD `reverted_by` text;--> statement-breakpoint
ALTER TABLE `payments` ADD `reverted_at` integer;