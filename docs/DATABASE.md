# DATABASE

## Persistence Store
File-backed JSON store at `.medislot-data/store.json` (configurable via `DATA_DIR` / `DB_FILE` in env/tests), managed via `JsonStore` and entity repositories.

## Entities (`src/types.ts` + `StoredUser`)
- **users (`StoredUser`):** `id`, `name`, `email` (unique), `phone` (unique), `role` (`patient|doctor|admin`), `accountStatus` (`active|suspended`), `doctorId?`, `passwordHash`, `createdAt`.
- **specializations (`Specialization`):** `id`, `name` (unique case-insensitive), `active`, `createdAt`.
- **doctors (`Doctor`):** `id`, `userId`, `tenantId`, `name`, `specialization`, `qualifications`, `experienceYears`, `registrationNo`, `consultationFee`, `slotDurationMinutes`, `clinicName`, `clinicAddress`, `locality`, `city`, `verificationStatus`, `confirmationModel`, `workingRules[]`, etc.
- **slots (`AvailabilitySlot`):** `id`, `tenantId`, `doctorId`, `dateKey`, `dateLabel`, `sessionLabel`, `timeLabel`, `state` (`available|booked|blocked`), `appointmentId?`.
- **appointments (`Appointment`):** `id`, `reference`, `tenantId`, `patientUserId`, `doctorId`, `slotId`, `status`, `confirmationModel`, `idempotencyKey?`, `flaggedClosure?`, `statusHistory[]`, `createdAt`, `updatedAt`.
- **notifications (`NotificationRecord`):** `id`, `recipientName`, `recipientRole`, `channel`, `template`, `appointmentRef?`, `summary`, `deliveryState`, `createdAt`.
- **auditLogs (`AuditEvent`):** `id`, `correlationId`, `actorName`, `actorRole`, `action`, `resourceType`, `resourceId`, `summary`, `reason?`, `timestamp`.
- **closedDates:** `Record<doctorId, string[]>`
