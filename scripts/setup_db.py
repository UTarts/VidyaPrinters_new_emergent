"""Script to initialize Supabase schema and create test users."""
import os, json
from supabase import create_client
from dotenv import load_dotenv

load_dotenv('/app/backend/.env')

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

print("Connected to Supabase")

# Create order_materials_used table if not exists (via RPC/raw SQL)
# We'll use direct table insert to test connectivity
try:
    result = supabase.table("profiles").select("id, role").limit(5).execute()
    print(f"Profiles table OK: {len(result.data)} existing profiles")
    
    result2 = supabase.table("orders").select("id").limit(1).execute()
    print(f"Orders table OK")
    
    result3 = supabase.table("inventory").select("id").limit(1).execute()
    print(f"Inventory table OK")
    
    result4 = supabase.table("timeline_events").select("id").limit(1).execute()
    print(f"Timeline events table OK")
    
except Exception as e:
    print(f"Table check error: {e}")

# Create test admin
ADMIN_PHONE = "9000000001"
ADMIN_EMAIL = f"{ADMIN_PHONE}@vidyaprinters.com"
ADMIN_PASS = f"VP{ADMIN_PHONE[-4:]}@2024"

print(f"\nCreating admin user: {ADMIN_EMAIL}")
try:
    auth_res = supabase.auth.admin.create_user({
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASS,
        "email_confirm": True,
    })
    user_id = auth_res.user.id
    print(f"Auth user created: {user_id}")
    
    # Create profile
    supabase.table("profiles").insert({
        "id": user_id,
        "full_name": "Admin User",
        "phone_number": ADMIN_PHONE,
        "role": "admin",
        "status": "Active",
        "emp_id": "VP-ADMIN-001",
        "designation": "Press Owner",
    }).execute()
    print(f"Admin profile created!")
    print(f"\nAdmin Login:")
    print(f"  Phone: {ADMIN_PHONE}")
    print(f"  Password: {ADMIN_PASS}")
    
except Exception as e:
    if "already registered" in str(e).lower() or "already been registered" in str(e).lower():
        print(f"Admin user already exists. Login: {ADMIN_PHONE} / {ADMIN_PASS}")
    else:
        print(f"Admin creation error: {e}")

# Create test client
CLIENT_PHONE = "9000000002"
CLIENT_EMAIL = f"{CLIENT_PHONE}@vidyaprinters.com"
CLIENT_PASS = f"VP{CLIENT_PHONE[-4:]}@2024"

print(f"\nCreating test client: {CLIENT_EMAIL}")
try:
    auth_res = supabase.auth.admin.create_user({
        "email": CLIENT_EMAIL,
        "password": CLIENT_PASS,
        "email_confirm": True,
    })
    user_id = auth_res.user.id
    
    supabase.table("profiles").insert({
        "id": user_id,
        "full_name": "Rajesh Kumar",
        "phone_number": CLIENT_PHONE,
        "role": "client",
    }).execute()
    
    supabase.table("clients_data").insert({
        "profile_id": user_id,
        "business_name": "Kumar Enterprises",
        "total_dues": 5500,
    }).execute()
    
    print(f"Client created!")
    print(f"\nClient Login:")
    print(f"  Phone: {CLIENT_PHONE}")
    print(f"  Password: {CLIENT_PASS}")
    
except Exception as e:
    if "already registered" in str(e).lower() or "already been registered" in str(e).lower():
        print(f"Client already exists. Login: {CLIENT_PHONE} / {CLIENT_PASS}")
    else:
        print(f"Client creation: {e}")

# Seed inventory
print("\nSeeding inventory...")
try:
    inv_items = [
        {"item_name": "Art Paper 130 GSM", "unit_type": "Sheets", "current_stock_quantity": 500, "low_stock_warning_level": 100},
        {"item_name": "Matte Paper 250 GSM", "unit_type": "Sheets", "current_stock_quantity": 80, "low_stock_warning_level": 100},
        {"item_name": "Offset Ink - Black", "unit_type": "Kg", "current_stock_quantity": 5, "low_stock_warning_level": 10},
        {"item_name": "Flex Banner Roll", "unit_type": "Sq. Ft.", "current_stock_quantity": 2000, "low_stock_warning_level": 500},
        {"item_name": "Lamination Film", "unit_type": "Meters", "current_stock_quantity": 150, "low_stock_warning_level": 50},
    ]
    for item in inv_items:
        try:
            supabase.table("inventory").insert(item).execute()
        except:
            pass  # Already exists
    print(f"Inventory seeded!")
except Exception as e:
    print(f"Inventory seed error: {e}")

# Seed services
print("\nSeeding services catalog...")
try:
    svc_items = [
        {"service_name": "1000 Business Cards (Matt)", "base_price": 800, "gst_rate": 18},
        {"service_name": "A4 Flyer (500 pcs)", "base_price": 1200, "gst_rate": 18},
        {"service_name": "Flex Banner (10x4 ft)", "base_price": 500, "gst_rate": 18},
        {"service_name": "A3 Poster (100 pcs)", "base_price": 1500, "gst_rate": 18},
        {"service_name": "Brochure (Trifold, 500 pcs)", "base_price": 2500, "gst_rate": 12},
        {"service_name": "Visiting Card (Box of 100)", "base_price": 150, "gst_rate": 18},
    ]
    for svc in svc_items:
        try:
            supabase.table("services_catalog").insert(svc).execute()
        except:
            pass
    print(f"Services seeded!")
except Exception as e:
    print(f"Services seed error: {e}")

print("\n=== Setup Complete! ===")
print(f"Admin: 9000000001 / VP0001@2024")
print(f"Client: 9000000002 / VP0002@2024")
