# BUSINESS RULES

- **BR-001:** Only doctors with `verificationStatus === 'approved'` appear in `GET /api/doctors` and `GET /api/doctors/:id`. Non-approved profiles return a neutral `404` without internal review notes.
- **BR-002:** Slot booking (`POST /api/appointments`) atomically validates slot availability server-side; unavailable slots return `409 SLOT_UNAVAILABLE` with up to 6 alternative open slots.
- **BR-003:** Booking supports idempotency via `idempotencyKey` scoped to `patientUserId`.
- **BR-004:** Initial appointment status is `confirmed` for `instant` doctors and `pending` for `approval` doctors.
- **BR-005:** Cancelling an appointment releases its linked slot (`state = 'available'`, `appointmentId = undefined`) only if `slot.appointmentId === appt.id`. Completed, cancelled, or rejected appointments cannot be cancelled.
- **BR-006:** Rescheduling secures the new slot first before releasing the old slot, and resets `flaggedClosure = false`.
- **BR-007:** Doctor queue transitions follow strict state machine: `pending -> confirmed|rejected`, `confirmed -> completed`, `pending|confirmed -> cancelled`.
- **BR-008:** Booked slots cannot be toggled to `blocked` directly; active appointments must be resolved first.
- **BR-009:** Closing a clinic date blocks all `available` slots on that date and flags (`flaggedClosure = true`) any `pending`/`confirmed` appointments on that date.
- **BR-010:** Admin rejecting or suspending a doctor requires a non-empty `reason`. Approving a doctor generates default slots if none exist.
- **BR-011:** Suspended user accounts cannot log in or use authenticated endpoints (`403`).
