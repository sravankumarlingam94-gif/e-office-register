# e-Office Register — Project Status

## Architecture
- React 18 + TypeScript + Tailwind (Vite), HashRouter for static hosting.
- Supabase project `e-office-register` (ap-south-1): Postgres, Auth, private Storage bucket `documents`.
- All writes to registers go through security-definer functions (`register_inward`, `register_outward`); tables have RLS.

## Completed (Phase 1)
- Schema: offices, sections, designations, profiles, user_roles, number_counters, inward_letters, outward_letters, documents, movements, audit_log, notifications.
- Roles: super_admin, office_admin, inward_clerk, outward_clerk, officer, section_employee, auditor.
- Atomic year-wise numbering per office (calendar or financial year); unique constraints on D.No / dispatch no.
- RLS: office-wise isolation, section-level access, confidential letters restricted, auditors read-only, anon denied.
- Append-only movements and audit_log (triggers); audit triggers on core tables; profile guard (only admins change office/section/status).
- App shell: sign in / sign up, dashboard, Inward and Outward registers (search, filters, pagination, print), register forms, offices, sections, designations, users & roles, audit log; English/Telugu; dark mode; mobile layout.

## Tests run
- Numbering, financial-year labels, cross-office block, office isolation, section/confidential visibility, auditor cannot update, no-role user sees nothing, privilege escalation blocked, profile guard, anon denied — all passed with synthetic users.
- Pending: append-only delete test (needs DB confirmation), concurrency stress test, cleanup of synthetic TSTA/TSTB data.

## Pending
- Phase 1: admin user-creation edge function (staff currently self-register, admin assigns role).
- Phase 2: document upload, PDF.js text extraction, Tesseract OCR (EN/TE), field extraction, duplicate detection.
- Phase 3: outward ↔ inward reply linking UI, acknowledgements.
- Phase 4: forwarding, receive/return/close, movement timeline, QR tracking, notifications.
- Phase 5: archives, carry-forward, imports, Excel/PDF/CSV export, reports.
- Phase 6: security review, backup, deployment.

## Decisions
- Separate Supabase project from the user's other apps.
- No external AI APIs; deterministic extraction first.
- Sign-up creates a profile with no role; nothing is visible until an admin assigns a role.

## Phase 2 (in progress) — letter upload and auto-fill
- Done: Inward form accepts a PDF or image, or a camera photo. PDF text is read with PDF.js; scanned pages and photos are recognised in the browser with Tesseract (English + Telugu). Letter No., letter date, sender, sender office, subject and references are suggested and highlighted for the clerk to check. The file is stored in the private `documents` bucket under `<office_id>/inward/<letter_id>/`, with a `documents` row (SHA-256, page count, extracted text). Register list shows "View letter" (5-minute signed link).
- Tested: auto-fill on a synthetic text PDF (all six fields correct); build passes.
- OCR engine and English/Telugu language data are served from the site itself (`/ocr`), so recognition needs no third-party server.
- Field rules cover letters (From/Sub/Ref), memos and G.O.s (ABSTRACT subject, G.O.O./Ms./Rt. numbers, "Read the following" references, signature above "To"/"Copy to").
- Tested end to end in the app: synthetic letter PDF; a scanned 3-page G.O. (PDF) — all six fields filled; page 1 of the same G.O. as a photo — five fields (signature is on page 2). OCR can misread individual characters (e.g. names, "&"), so the clerk checks the highlighted fields.
- Not yet tested: live upload to storage from a real login.
- Pending: outward attachments, re-extraction, version history.
