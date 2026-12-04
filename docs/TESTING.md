# TESTING

## Strategy
Integration and unit tests in `backend/tests/` executed via Node's built-in test runner (`node --import tsx --test` or `tsx --test`) using isolated temporary data directories.

## Priority Coverage
1. Health check & public discovery (only approved doctors visible, neutral 404 for pending/rejected).
2. Authentication (login, register patient/doctor, demo login, logout revocation, suspended user block).
3. Authorization (RBAC role checks, horizontal ownership checks on cancel/reschedule/doctor queue).
4. Validation (400/422 on malformed inputs, required rejection reason).
5. Critical business rules (atomic slot booking, `409 SLOT_UNAVAILABLE` with alternatives, idempotency key, reschedule lock-then-release, doctor transitions, close-date flagging).
