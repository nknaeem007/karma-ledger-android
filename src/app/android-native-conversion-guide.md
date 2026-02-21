# Karma Ledger: Android Native Conversion Master Guide

This document contains high-quality prompts for a native Android developer to rebuild the Karma Ledger features using **Kotlin**, **Jetpack Compose**, and **RoomDB (SQLite)**.

---

## 1. Core UI/UX & Theming
**Prompt:**
Create a native Android application using Kotlin and Jetpack Compose that replicas the "Karma Ledger" web app's UI. 
- **Toolkit:** Jetpack Compose with Material Design 3.
- **Theming:** Implement dynamic theming (Material You). Default palette: Primary `#19590%40%`, Background `White`.
- **Fonts:** `Space Grotesk` for headlines, `Inter` for body.
- **Icons:** Map **Lucide** icons to **Material Symbols** (e.g., `Users` -> `group`, `Scale` -> `receipt_long`).
- **Navigation:** Use a `NavigationBar` (Bottom Nav) with destinations: Dashboard, Employees, Generate Slip, Gallery, and Settings. Use a `ModalBottomSheet` for quick action forms (Add Transaction/Employee).

---

## 2. Dashboard: Date Range Filter
**Prompt:**
Implement a `TransactionDateFilter` component for the Dashboard.
- **Visuals:** A horizontal `Row` with `<` (Previous), a central `OutlinedButton` (Date Display), and `>` (Next) buttons.
- **Logic:** Default to the last 7 days. 
- **Arrow Interaction:** Shifting the arrows moves the entire selected range by one day (e.g., "Jan 12-18" becomes "Jan 11-17").
- **Date Picker:** Tapping the center opens a Material 3 `DateRangePicker` dialog.
- **State:** Manage start/end dates in a `ViewModel` and filter the transaction list reactively.

---

## 3. Category Management (Settings)
**Prompt:**
Build a Category Management system in the Settings.
- **Storage:** RoomDB table `Category` with fields: `id`, `name`, `type` (Credit/Debit), `iconName` (String), `color` (Hex), `isSpecial` (Boolean), `hasCounter` (Boolean).
- **UI:** A tabbed interface (Credit/Debit). Each row shows an icon in a colored circle, category name, and badges for "Special" or "Counter".
- **Icon Picker:** A dialog containing a search field and a `LazyVerticalGrid` of Material Symbols. Store only the icon name string in SQLite.
- **Color Picker:** A `LazyRow` of selectable color circles.

---

## 4. Special Category Report
**Prompt:**
Implement the "Special Report" feature.
- **Logic:** Query transactions where the linked category has `isSpecial = true`.
- **UI:** A filterable list by Date Range, Category, and Employee.
- **Summary:** A sticky footer showing the "Total Amount" of filtered transactions.
- **Export:** Implement PDF generation using the `PdfDocument` API. The PDF must include the company logo, header, a clean data table, and a total summary.

---

## 5. Payment Slip Generation
**Prompt:**
Create the "Generate Payment Slip" form.
- **Fields:** Employee selector (searchable dropdown), Pay Period (Month Picker), Earnings (Hours, Hourly Rate - with auto-calc for 8hr/12hr rates), and Bonus.
- **Deductions:** Automatically fetch and display the employee's current negative balance as "Existing Debit". Allow adding "Special" or "Custom" deductions.
- **Live Preview:** A summary card showing Gross, Deductions, and Net Pay in real-time.
- **Image Generation:** Create a hidden Composable template. When "Generate" is clicked, capture the Composable as a `Bitmap`, save it as a JPG to `Pictures` via `MediaStore`, and update the database balances.

---

## 6. Payment Slip Gallery & SQLite Flow
**Prompt:**
Build an offline-first "Payment Slip Gallery".
- **Persistence:** Use RoomDB to store metadata (`imagePath`, `employeeName`, `status`, `timestamp`).
- **Views:** Switch between a 3-column Grid (large thumbnails) and a List view.
- **Status Stamps:** In Grid view, overlay a status badge (Paid, Pending, etc.) rotated by -12 degrees over the image.
- **Signature Workflow:** If marking a slip as "Paid", open a `SignaturePad` (Canvas). Upon saving, use a native `Canvas` to watermark the signature and timestamp onto the original slip image and update SQLite.

---

## 7. Bulk Advance Debit
**Prompt:**
Implement the "Bulk Advance" screen.
- **Flow:** Show a list of all employees with an amount input field per row.
- **Action:** A "Sign" button per row. Tapping it opens a `SignatureDialog`.
- **Instant Save:** Once signed, immediately generate a `Debit` transaction in RoomDB, save the signature PNG, and update the UI row with a green checkmark and "Completed" state.

---

## 8. Bulk Transactions
**Prompt:**
Create the "Bulk Transactions" tool.
- **Employee Selection:** A card with Search, Company, and Group filters. Include a "Select All" checkbox and a selection counter.
- **Transaction Details:** A second card to set Type (Credit/Debit), Amount, Category, and optional Attachment.
- **Processing:** When applied, use a `Coroutine` to loop through all selected IDs and insert individual transaction records into RoomDB.
