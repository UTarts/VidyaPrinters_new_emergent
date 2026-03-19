import os
import logging
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Vidya Printers ERP API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

supabase_admin: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Vidya Printers ERP"}


class CreateUserRequest(BaseModel):
    full_name: str
    phone_number: str
    email: str
    password: str
    business_name: str = ""
    role: str = "client"
    designation: str = ""
    emp_id: str = ""


@app.post("/api/admin/create-client")
async def create_client_user(req: CreateUserRequest):
    try:
        # Create auth user
        auth_res = supabase_admin.auth.admin.create_user({
            "email": req.email,
            "password": req.password,
            "email_confirm": True,
        })
        user_id = auth_res.user.id

        # Create profile
        supabase_admin.table("profiles").insert({
            "id": user_id,
            "full_name": req.full_name,
            "phone_number": req.phone_number,
            "role": "client",
        }).execute()

        # Create client data
        client_row = {"profile_id": user_id, "total_dues": 0}
        if req.business_name:
            client_row["business_name"] = req.business_name
        supabase_admin.table("clients_data").insert(client_row).execute()

        return {"success": True, "profile_id": user_id}
    except Exception as e:
        logger.error(f"Create client error: {e}")
        return {"success": False, "error": str(e)}


@app.post("/api/admin/create-employee")
async def create_employee_user(req: CreateUserRequest):
    try:
        auth_res = supabase_admin.auth.admin.create_user({
            "email": req.email,
            "password": req.password,
            "email_confirm": True,
        })
        user_id = auth_res.user.id

        # Build profile data - gracefully handle missing columns
        profile_data = {
            "id": user_id,
            "full_name": req.full_name,
            "phone_number": req.phone_number,
            "role": req.role,
            "permissions": {
                "orders": {"view": True, "create": True, "edit_status": True, "delete": False, "record_payment": False},
                "inventory": {"view": True, "add": False, "log_waste": True},
                "customers": {"view": True, "create": False, "send_messages": True},
                "financials": {"view_dashboard": False, "log_expense": False, "export_gst": False},
                "catalog": {"view": True, "manage": False},
            },
        }
        # Try to add optional columns (may not exist in older schema)
        optional_cols = {}
        if req.designation:
            optional_cols["designation"] = req.designation
        if req.emp_id:
            optional_cols["emp_id"] = req.emp_id

        try:
            supabase_admin.table("profiles").insert({**profile_data, **optional_cols, "status": "Active"}).execute()
        except Exception:
            # Fallback without optional cols if schema doesn't have them
            supabase_admin.table("profiles").insert(profile_data).execute()

        return {"success": True, "profile_id": user_id}
    except Exception as e:
        logger.error(f"Create employee error: {e}")
        return {"success": False, "error": str(e)}


class ResetPasswordRequest(BaseModel):
    user_id: str
    new_password: str


@app.post("/api/admin/reset-password")
async def reset_password(req: ResetPasswordRequest):
    try:
        supabase_admin.auth.admin.update_user_by_id(
            req.user_id,
            {"password": req.new_password}
        )
        return {"success": True}
    except Exception as e:
        logger.error(f"Reset password error: {e}")
        return {"success": False, "error": str(e)}


@app.get("/api/admin/dashboard-stats")
async def get_dashboard_stats():
    try:
        orders = supabase_admin.table("orders").select("id, status, total_amount, amount_paid, created_at").execute()
        inventory = supabase_admin.table("inventory").select("id, current_stock_quantity, low_stock_warning_level").execute()
        clients = supabase_admin.table("clients_data").select("total_dues").execute()

        order_data = orders.data or []
        inv_data = inventory.data or []
        client_data = clients.data or []

        total_orders = len(order_data)
        pending_jobs = sum(1 for o in order_data if o["status"] in ["Pending", "Printing", "Awaiting Approval"])
        low_stock = sum(1 for i in inv_data if i["current_stock_quantity"] <= i["low_stock_warning_level"])
        total_dues = sum(c["total_dues"] or 0 for c in client_data)
        total_revenue = sum(o["amount_paid"] or 0 for o in order_data)

        return {
            "success": True,
            "stats": {
                "total_orders": total_orders,
                "pending_jobs": pending_jobs,
                "low_stock": low_stock,
                "total_dues": total_dues,
                "total_revenue": total_revenue,
            }
        }
    except Exception as e:
        logger.error(f"Dashboard stats error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
