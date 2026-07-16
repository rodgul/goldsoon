---
name: HMS schema facts
description: Actual column names in employees and patients tables; what's been added and what already existed
---

## employees table (29 columns as of 2026-07-15)

Existing before enhancement: id, first_name, last_name, gender, department_id, designation, phone, email, salary, address, status, joining_date, is_doctor, license_number, specialization, qualification, years_experience, clerk_user_id, approval_status, created_at, updated_at

**Added during enhancement:**
- date_of_birth (date)
- license_authority (text)
- license_expiry (date)
- university (text)
- languages (text — comma-separated free text)
- documents (text — JSON string of `{type: string, reference: string}[]`)
- consultation_fee (numeric 10,2)
- preferred_department (text)

**Why:** The doctor registration spec required extended credential and profile fields.

**How to apply:** drizzle-kit push creates new columns when schema file is updated. For additive-only changes in a fresh DB, `yes | pnpm --filter @workspace/db run push` works safely. For existing production DBs with data, use `psql "$DATABASE_URL" ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.

## patients table

Existing before enhancement: id, first_name, last_name, gender, age, date_of_birth, address, phone, email, emergency_contact (single text), patient_type, blood_group, disease, admission_date, discharge_date, status, assigned_doctor_id, notes, clerk_user_id, created_at, updated_at

**Added during enhancement:**
- emergency_contact_name (text)
- emergency_contact_relationship (text)
- emergency_contact_phone (text)
- allergies (text)
- medical_history (text)
- current_medications (text)
- previous_surgeries (text)
- insurance_provider (text)
- insurance_number (text)
- policy_holder_name (text)

**Note:** The old `emergency_contact` (single text) column was kept to avoid breaking any existing data. New registrations populate the three separate columns.

## Important column name mapping

- `yearsExperience` in Drizzle schema → `years_experience` in DB (NOT `years_of_experience`)
- `consultationFee` → `consultation_fee` (numeric, stored as string in Drizzle; parse with `parseFloat` when returning to client)
