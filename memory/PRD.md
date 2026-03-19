# Vidya Printers ERP — Product Requirements Document

## Original Problem Statement
Build a world-class SaaS-like ERP and CRM for Vidya Printers (commercial printing press) with:
- "Jewel & Luxury" theme: Deep Violet, Indigo, Gold
- Fully responsive: persistent sidebar (desktop) + bottom nav (mobile)
- React (CRA) + FastAPI + Supabase (PostgreSQL)

## Target Audience
- Admin/Owner: Full access to all modules
- Employees: Limited access per permissions JSON
- Clients: Self-service portal (orders, dues, invoices)

## Architecture
- Frontend: React + Tailwind CSS + react-router-dom + Supabase JS
- Backend: FastAPI (Python) + Supabase service role
- DB: Supabase PostgreSQL
- Auth: Supabase Auth (phone@vidyaprinters.com format)
- Storage: Cloudinary (image/file uploads)
- PDF: jspdf + jspdf-autotable

## Test Credentials
- Admin: phone=9000000001, password=VP0001@2024
- Client: (check setup_db.py)

## What's Been Implemented (as of Mar 2026)

### COMPLETED ✅
1. **Full App Scaffold** — React + FastAPI + Supabase connections
2. **Authentication** — Supabase login (phone → email@vidyaprinters.com)
3. **Theme System** — Jewel & Luxury dark violet theme, CSS variables, dark/light toggle (default: dark)
4. **Layout** — Persistent sidebar on desktop (lg:ml-64), bottom nav on mobile, FAB
5. **Dashboard** — Stats cards, factory floor machines, recent activity, privacy toggle (blurs revenue)
6. **Orders List** — Violet theme, filter tabs, create new order button
7. **New Order** — Invoice builder with client search, line items, totals
8. **Order Hub** — Telegram-style chat interface with:
   - Timeline tab (send notes, view events as chat bubbles)
   - Materials tab (log inventory usage)
   - Details tab (order items, job notes)
   - Image/file upload via Cloudinary (attachment button)
   - PDF download (jspdf invoice generation)
   - Payment recording modal
   - Status flow bar (Pending → Awaiting Approval → Printing → Ready → Collected)
9. **Customers List** — Card view, search, filter
10. **Customer Hub** — WhatsApp-style chat with:
    - Chat timeline per client
    - Financial drawer (dues, stats, order history)
    - Quick reply chips (payment reminder, order ready, etc.)
    - WhatsApp direct link
    - Image/file upload via Cloudinary
    - Dues alert banner
11. **Inventory** — Stock management, low stock alerts, suppliers
12. **Financials** — Expense tracking, ledger view
13. **Employees** — Staff directory, add employee modal, permissions
14. **CSS Foundation** — CSS variable bridge, modal classes, chat bubbles, sz-* icon sizes

## Pending / Backlog

### P0 (Critical)
- [ ] DB Schema fix: Add `designation`, `emp_id`, `status` columns to `profiles` table in Supabase (migration needed)

### P1 (Important)
- [ ] Cloudinary upload preset: Create "ml_default" unsigned preset in Cloudinary dashboard for uploads to work
- [ ] PDF: QR code for payments (scan to pay static image) in PDF footer
- [ ] Services page: Service catalog with pricing
- [ ] Client Self-Service Portal (ClientDashboard.jsx) polish

### P2 (Nice to Have)
- [ ] Granular permissions enforcement (read permissions JSON, restrict UI)
- [ ] Employee Hub detail page (/employees/:id)
- [ ] GST Tax Export (CSV/Excel)
- [ ] Artwork Approval Pipeline in OrderHub
- [ ] Machine time-tracking automation
- [ ] Dashboard analytics charts

## Key CSS Variables (index.css)
- `--bg`: Page background
- `--surface`, `--surface-2`: Card surfaces
- `--border`: Border color
- `--text`, `--text-2`, `--text-3`: Text hierarchy
- `--primary`: #6D28D9 (violet)
- `--gradient-primary`: violet → indigo gradient
- `--shadow-primary`: violet glow shadow

## API Endpoints (Backend)
- POST /api/admin/create-client
- POST /api/admin/create-employee
- POST /api/admin/reset-password
- GET /api/admin/dashboard-stats

## DB Tables (Supabase)
- profiles (id, full_name, phone_number, role, permissions)
- clients_data (id, profile_id, business_name, total_dues, gst_number)
- orders (id, client_id, status, total_amount, amount_paid, display_id, job_notes)
- order_items (id, order_id, custom_service_name, quantity, unit_price, total_line_amount, gst_rate)
- timeline_events (id, order_id, client_id, event_type, description, author_name, file_url, amount)
- inventory (id, item_name, unit_type, current_stock_quantity, low_stock_warning_level)
- order_materials_used (id, order_id, inventory_id, quantity_used)
- expenses (id, amount, category, description, date)
