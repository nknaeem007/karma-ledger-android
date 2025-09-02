# **App Name**: Karma Ledger

## Core Features:

- Add/Edit Employee: Allows admin to add and edit employee details, including name, phone (optional), profile photo (optional), company (optional), and group (optional).
- View Employee Profiles: Displays all employee profiles in a searchable list format, including each employee's transaction history.
- Create Payment Slips: Enables the generation of payment slips with calculations based on hours worked × rate, including options to add advance deductions and custom expense fields. Supports bulk generation for multiple employees.
- Transaction List with Filters: Presents a scrollable transaction feed on the home page, filterable by day, week, month, year, company, group, and custom date range.
- Backup and Restore: Facilitates manual and automatic backups to local storage and Google Drive, with options to restore from these backups. The LLM is a tool to decide whether backup metadata includes timestamp and app version.
- Admin/Guest Login: Manages admin and guest user authentication with password reset functionality and admin-controlled guest account creation.
- SMS Integration: Allows the admin to send a link or SMS to employees with advance payment details. The LLM is a tool to create personalized messages.

## Style Guidelines:

- Primary color: Indigo (#4B0082) to convey trust, professionalism, and a modern feel.
- Background color: Light gray (#F0F0F0), offering a clean and neutral backdrop that ensures readability and reduces visual fatigue.
- Accent color: Violet (#8A2BE2), providing contrast to draw attention to important actions and elements, enhancing user interaction.
- Font pairing: 'Space Grotesk' (sans-serif) for headlines and 'Inter' (sans-serif) for body text, to combine a techy feel with modern readability.
- Code font: 'Source Code Pro' (monospace) for displaying code snippets.
- Minimalist line icons representing employee management, transactions, and settings, ensuring clarity and a modern aesthetic.
- Responsive design that adapts seamlessly to different screen sizes, with a two-column layout on desktop and a single-column layout on mobile for optimal usability.