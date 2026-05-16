# Family Expense Tracker

Family Expense Tracker is a responsive, fast, offline-capable expense tracker that works as a static site. Data persists locally without a backend.

<!--
Implementation Plan:
1. Scaffold project structure and base HTML/CSS (matte black theme).
2. Implement utility functions (formatting, ID gen, sanitization).
3. Build the local storage layer with data migration support.
4. Implement core CRUD logic for transactions with validation.
5. Create dashboard summaries (income, expense, net, chart).
6. Add filtering, searching, sorting, and grouping for the transaction list.
7. Integrate a simple budget feature with visual warnings.
8. Implement JSON Import/Export and CSV Export.
9. Refine accessibility (focus traps, ARIA).
10. Final UI polish and responsive adjustments.
-->

## Features
- **Local App Lock**: Secure your offline data with a Username and Password.
- Add, edit, duplicate, and delete (with undo) expenses and income.
- Dashboard with monthly summaries, category breakdown, and budget progress.
- Transaction list with filtering, searching, and sorting.
- Offline support via `localStorage` (works completely over `file://` with no server needed).
- Import/Export functionality for JSON and CSV.
- Matte black, responsive UI with staggered micro-animations.

## How to Run
Simply open the `index.html` file in any modern web browser. No local server or build tools are required!

## Data Schema
Data is stored in `localStorage` under the key `expenseTracker:data`.

```json
{
  "version": 1,
  "settings": {
    "currencySymbol": "₹",
    "budget": 50000
  },
  "transactions": [
    {
      "id": "1234-5678-9012",
      "type": "expense",
      "amount": 1500.50,
      "category": "Food",
      "date": "2026-05-16",
      "note": "Lunch with friends",
      "paymentMethod": "Card",
      "createdAt": "2026-05-16T10:00:00Z",
      "updatedAt": "2026-05-16T10:00:00Z"
    }
  ]
}
```

## Manual Test Checklist
- [ ] Add an expense and check if it appears in the list and dashboard.
- [ ] Add an income and verify dashboard net changes.
- [ ] Edit a transaction and ensure details update.
- [ ] Delete a transaction and click "Undo" before the toast disappears to restore it.
- [ ] Set a budget and observe the visual indicator on the dashboard.
- [ ] Use filters (type, category, date) to narrow down the transaction list.
- [ ] Export data to CSV.
- [ ] Export to JSON, delete all data, and import the JSON back.

## Future Improvements
- Multi-currency support.
- Recurring transactions.
- Cloud sync (e.g., Google Drive / Dropbox integration).
- Custom categories.
