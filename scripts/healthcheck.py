#!/usr/bin/env python3
"""Comprehensive health check for Creed CRM — tests every API endpoint + key flows."""
import json, time, sys, urllib.request, urllib.error

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
TOKEN = None  # No auth needed for this app

def api(method, path, body=None):
    url = f"{BASE}{path}"
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(url, method=method, data=data, headers={"Content-Type": "application/json"} if body else {})
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            content = res.read()
            try:
                return res.status, json.loads(content)
            except:
                return res.status, content.decode()[:200]
    except urllib.error.HTTPError as e:
        body_text = e.read().decode()[:200]
        try:
            return e.code, json.loads(body_text)
        except:
            return e.code, body_text
    except Exception as e:
        return 0, str(e)

passed = 0
failed = 0
warnings = []

print(f"\n{'='*70}")
print(f"  Creed CRM Health Check — {BASE}")
print(f"{'='*70}\n")

# ─── GET endpoints (read) ───
print("─── READ endpoints ───")
get_endpoints = [
    ("/api/dashboard", "Dashboard aggregates"),
    ("/api/forecast", "Lead projection + forecast"),
    ("/api/leads", "Leads list"),
    ("/api/leads?stage=won", "Leads filtered by stage"),
    ("/api/leads?stage=new", "Leads new stage"),
    ("/api/pipeline", "Pipeline kanban"),
    ("/api/contacts", "Contacts list"),
    ("/api/companies", "Companies list"),
    ("/api/campaigns", "Campaigns list"),
    ("/api/followups", "Follow-ups list"),
    ("/api/tasks", "Tasks list"),
    ("/api/templates", "Templates list"),
    ("/api/emails", "Email log"),
    ("/api/payments", "Payments list"),
    ("/api/calendar", "Calendar events"),
    ("/api/integrations", "Integrations list"),
    ("/api/webhooks", "Webhooks list"),
    ("/api/audit", "Audit log"),
    ("/api/users", "Team members"),
    ("/api/activity", "Activity feed"),
    ("/api/settings", "User profile"),
    ("/api/notifications", "Notifications"),
]
for path, desc in get_endpoints:
    status, body = api("GET", path)
    ok = status == 200 and (isinstance(body, dict) and body.get("ok") is True)
    if ok:
        count = len(body.get("data", [])) if isinstance(body.get("data"), list) else "✓"
        print(f"  ✓ {status} {path:40} {desc:30} ({count} items)" if isinstance(count, int) else f"  ✓ {status} {path:40} {desc}")
        passed += 1
    else:
        print(f"  ✗ {status} {path:40} {desc} — {str(body)[:80]}")
        failed += 1

# ─── Lead detail (need a real ID) ───
print("\n─── Lead detail (with real ID) ───")
status, body = api("GET", "/api/leads?stage=new")
if status == 200 and isinstance(body, dict) and body.get("data"):
    lead_id = body["data"][0]["id"]
    status, body = api("GET", f"/api/leads/{lead_id}")
    if status == 200 and body.get("ok"):
        print(f"  ✓ {status} /api/leads/{{id}}                 Lead detail with relations")
        passed += 1
    else:
        print(f"  ✗ {status} /api/leads/{{id}} — {str(body)[:80]}")
        failed += 1
else:
    print(f"  ! Skipping lead detail — no leads found")
    warnings.append("No leads in DB to test detail endpoint")

# ─── POST: lead generation ───
print("\n─── Lead Generator (POST) ───")
status, body = api("POST", "/api/leads/generate", {"icp": "B2B SaaS companies in North America with 50-200 employees", "count": 3})
if status == 200 and body.get("ok"):
    gen_count = len(body["data"]["leads"])
    vertical = body["data"]["vertical"]
    print(f"  ✓ {status} /api/leads/generate               Generated {gen_count} leads (vertical={vertical})")
    passed += 1
    # Test import
    status, body = api("POST", "/api/leads/generate/import", {"leads": body["data"]["leads"][:2]})
    if status == 200 and body.get("ok"):
        print(f"  ✓ {status} /api/leads/generate/import       Imported {body['data']['inserted']} leads, skipped {body['data']['skipped']}")
        passed += 1
    else:
        print(f"  ✗ {status} /api/leads/generate/import — {str(body)[:80]}")
        failed += 1
else:
    print(f"  ✗ {status} /api/leads/generate — {str(body)[:80]}")
    failed += 1

# ─── POST: create lead, then delete ───
print("\n─── Lead CRUD ───")
status, body = api("POST", "/api/leads", {"name": "Test Lead Healthcheck", "email": f"healthcheck-{int(time.time())}@test.com", "value": 42000, "stage": "qualified", "source": "website"})
if status == 200 and body.get("ok"):
    new_id = body["data"]["id"]
    print(f"  ✓ {status} POST /api/leads                   Created lead {new_id[:12]}...")
    passed += 1
    # PATCH
    status, body = api("PATCH", f"/api/leads/{new_id}", {"stage": "proposal", "value": 55000})
    if status == 200 and body.get("ok"):
        print(f"  ✓ {status} PATCH /api/leads/{{id}}              Updated to stage={body['data']['stage']}, value={body['data']['value']}")
        passed += 1
    else:
        print(f"  ✗ {status} PATCH /api/leads/{{id}} — {str(body)[:80]}")
        failed += 1
    # DELETE
    status, body = api("DELETE", f"/api/leads/{new_id}")
    if status == 200 and body.get("ok"):
        print(f"  ✓ {status} DELETE /api/leads/{{id}}             Deleted test lead")
        passed += 1
    else:
        print(f"  ✗ {status} DELETE /api/leads/{{id}} — {str(body)[:80]}")
        failed += 1
else:
    print(f"  ✗ {status} POST /api/leads — {str(body)[:80]}")
    failed += 1

# ─── AI endpoints ───
print("\n─── AI endpoints ───")
status, body = api("POST", "/api/ai/chat", {"message": "Hello, who are you?"})
if status == 200 and body.get("ok"):
    print(f"  ✓ {status} /api/ai/chat                       Response: {body['data']['content'][:60]}...")
    passed += 1
else:
    print(f"  ✗ {status} /api/ai/chat — {str(body)[:80]}")
    failed += 1

# Get a lead ID for AI scoring
status, body = api("GET", "/api/leads?stage=qualified")
if status == 200 and body.get("data"):
    lead_id = body["data"][0]["id"]
    status, body = api("POST", "/api/ai/lead-score", {"leadId": lead_id})
    if status == 200 and body.get("ok"):
        print(f"  ✓ {status} /api/ai/lead-score                 Score: {body['data']['score']}/100")
        passed += 1
    else:
        print(f"  ✗ {status} /api/ai/lead-score — {str(body)[:80]}")
        failed += 1
    status, body = api("POST", "/api/ai/summarize", {"leadId": lead_id})
    if status == 200 and body.get("ok"):
        print(f"  ✓ {status} /api/ai/summarize                  Summary: {body['data']['summary'][:60]}...")
        passed += 1
    else:
        print(f"  ✗ {status} /api/ai/summarize — {str(body)[:80]}")
        failed += 1

# ─── Telegram + social share ───
print("\n─── Telegram + Social ───")
status, body = api("POST", "/api/integrations/telegram/test", {"botToken": "invalid:test", "chatId": "123"})
if status in (200, 400):
    print(f"  ✓ {status} /api/integrations/telegram/test    Correctly rejects invalid token")
    passed += 1
else:
    print(f"  ✗ {status} /api/integrations/telegram/test — {str(body)[:80]}")
    failed += 1

status, body = api("POST", "/api/social/share", {"platform": "mastodon", "text": "Test post"})
if status == 400 and "not configured" in str(body.get("error", "")):
    print(f"  ✓ {status} /api/social/share                  Correctly reports unconfigured")
    passed += 1
else:
    print(f"  ✗ {status} /api/social/share — {str(body)[:80]}")
    failed += 1

# ─── Export ───
print("\n─── Export ───")
status, body = api("POST", "/api/export", {"format": "csv", "entity": "leads"})
if status == 200 and body.get("ok"):
    print(f"  ✓ {status} /api/export (CSV)                  {body['data']['count']} leads exported")
    passed += 1
else:
    print(f"  ✗ {status} /api/export — {str(body)[:80]}")
    failed += 1

# ─── Summary ───
print(f"\n{'='*70}")
print(f"  RESULT: {passed} passed, {failed} failed, {len(warnings)} warnings")
print(f"{'='*70}\n")
for w in warnings:
    print(f"  ! {w}")
sys.exit(1 if failed > 0 else 0)
