ALTER TABLE public.cases DROP CONSTRAINT IF EXISTS cases_status_check;
ALTER TABLE public.cases ADD CONSTRAINT cases_status_check CHECK (status = ANY (ARRAY['intake','classified','review','ready','delivered','closed','escalated']));

ALTER TABLE public.cases DROP CONSTRAINT IF EXISTS cases_notice_class_check;
ALTER TABLE public.cases ADD CONSTRAINT cases_notice_class_check CHECK (
  notice_class = ANY (ARRAY[
    'sa-late-filing',
    'mtd-late-submission',
    'mtd-late-payment',
    'utility-water',
    'utility-energy',
    'other'
  ])
);