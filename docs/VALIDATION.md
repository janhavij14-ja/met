# VALIDATION

All untrusted request bodies, params, and queries are validated in `backend/src/validators/` and enforced via `validate` middleware before reaching controllers:
- **Auth:** `identifier` + `password` required on login; email format, non-empty phone, min 6-char password on registration; `role` enum on demo login.
- **Appointments:** `doctorId`, `slotId`, `attendeeName`, `patientPhone` required on booking; `newSlotId` required on reschedule.
- **Doctor Portal:** `action` enum (`accept|reject|complete|cancel`) on transition; `slotDurationMinutes` (`15|20|30`) & `confirmationModel` (`instant|approval`) on schedule; `dateKey` & `timeLabel` on slot add.
- **Admin:** `decision` enum (`approved|rejected|suspended|pending_review`) and required `reason` for `rejected`/`suspended`; non-empty specialization `name`; `accountStatus` enum (`active|suspended`).
