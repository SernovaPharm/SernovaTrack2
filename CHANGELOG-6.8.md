# 6.8 — Print/PDF + Excel, History tabs, request lists, admin balances

## Rep app
- Print / PDF works in Today, Plan and every History tab. A4, black and white, company name + logo from Settings, issue date, and the applied filter on the paper.
- Excel export writes a real .xlsx (opens in Excel / Google Sheets), Arabic right-to-left sheet, column widths, autofilter, numbers stay numbers. Works offline (the sheet library ships inside the app).
- On a phone the export downloads the file; inside the Android wrapper it goes through the app bridge / share sheet when available.
- Plan print/Excel now carries two sheets: the whole week + the selected day (with start time and start point).
- History tabs: Visits, Plans, Leaves, Time off, Expenses, Car expenses, Customer requests, Events. Counters on every tab, status filter (All / Approved / Pending / Rejected), and rejected rows show the manager's reason.
- Plans tab: every weekly plan the rep sent with Submitted / Approved / Returned, returned days listed, tap for the day-by-day detail.
- Every request tab (Leaves, Time off, Expenses, Car expenses, Customer request, Events) now shows "My requests" under the form: all statuses, live, with the rejection reason, tap for the full request.
- Leave types come from Settings; the type list shows the allowance days.

## Dashboard
- Rejecting a request asks for a reason (optional) and stores it; the rep sees it in History and in the notification.
- Status filter on Leaves / Time off, Expenses / Car expenses, Customer requests and Events.
- Settings: Leave types table (name, days, who: all / reps / managers) and a Leave balance + Monthly visits target table with a role filter, saved to settings/branding and live for the rep app.
- The leave balance and visits target fields were removed from the employee add/edit form (still shown in the employees table).
