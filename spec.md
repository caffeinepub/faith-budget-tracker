# Faith Budget Tracker

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Full-stack Faith Budget Tracker application
- Motoko backend with Transactions data store
- OCR credit slip processing via Tesseract.js (browser-based)
- Automatic allocation calculator (Tithe 10%, Business 40%, Personal 20%, Emergency 10%, Savings 20%)
- Dashboard screen with totals and charts (donut + bar)
- Add Transaction screen with image upload/capture, OCR extraction, manual correction, and save
- Transaction History screen with list view and detail modal
- Reports screen with monthly summaries and allocation trend graphs
- CSV export functionality
- Search by client name
- Date range filter
- Dark mode toggle
- Mobile-first bottom navigation bar

### Modify
- N/A (new project)

### Remove
- N/A (new project)

## Implementation Plan

### Backend (Motoko)
1. Define `Transaction` record type with fields: id (Nat), date (Text), client_name (Text), reason (Text), credit_amount (Float), tithe_amount (Float), business_amount (Float), personal_amount (Float), emergency_amount (Float), savings_amount (Float), slip_image (Text)
2. Stable variable: `transactions : [Transaction]` with auto-increment ID counter
3. `addTransaction(input)` -- accepts all fields except id/allocations, computes allocations, appends and returns new transaction
4. `getTransactions()` -- returns all transactions
5. `getTransaction(id: Nat)` -- returns single transaction by id
6. `deleteTransaction(id: Nat)` -- removes a transaction
7. `updateTransaction(id: Nat, input)` -- updates a transaction

### Frontend
1. Install Tesseract.js and Recharts (charts library)
2. App shell with bottom navigation (Dashboard, Add, History, Reports)
3. Dark mode context with toggle persisted to localStorage
4. **Dashboard**: stat cards (Total Income, Tithe, Business, Personal, Emergency, Savings), donut chart for category distribution, bar chart for monthly income trends
5. **Add Transaction**: image upload via file input + camera capture, Tesseract.js OCR pipeline, extracted field auto-fill (client_name, reason, date, credit_amount), manual edit form, preview allocated amounts before saving, submit to backend
6. **Transaction History**: paginated/scrollable list with search (client name) and date range filter, tap to open detail sheet showing slip image, all fields, and percentage breakdown
7. **Reports**: monthly income table, total tithe/savings summaries, line/area chart for allocations over time
8. **CSV Export**: client-side CSV generation from all transactions with all fields
9. All screens mobile-first with responsive layout
