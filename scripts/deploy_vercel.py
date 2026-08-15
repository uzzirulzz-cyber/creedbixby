#!/usr/bin/env python3
"""
Deploy /home/z/my-project (Creed CRM v2 — Next.js) to Vercel project `creed`
under team `bixx` using the Vercel REST API.

Strategy:
  1. Walk the project directory, collect files (skip node_modules, .next, .git, dev.log, etc.)
  2. For each file: compute SHA1 of content, upload to /v2/files/{sha} if not already uploaded
  3. Build a flat files array: [{ file: path, sha: hash, size: N }, ...]
  4. POST /v13/deployments with the manifest + projectSettings.framework=nextjs + target=production
  5. Poll the deployment status until READY
"""
import os, sys, hashlib, json, time, urllib.request, urllib.error, pathlib, concurrent.futures

TOKEN = os.environ.get("VERCEL_TOKEN", "")
if not TOKEN:
    print("ERROR: Set VERCEL_TOKEN env var (your Vercel API token from vercel.com/account/tokens)")
    sys.exit(1)
PROJECT = os.environ.get("VERCEL_PROJECT", "creed")
TEAM_ID = os.environ.get("VERCEL_TEAM_ID", "team_20yKo8SmD2MWrJ9us3Vqgq1H")
ROOT = os.environ.get("PROJECT_ROOT", "/home/z/my-project")

SKIP_DIRS = {"node_modules", ".next", ".git", ".zscripts", "creed-source", "tests", "upload", "scripts", "download", "skills", "examples", "mini-services", ".vercel"}
SKIP_FILES = {"dev.log", "server.log", "bun.lock", ".DS_Store", "todo.md"}
SKIP_FILE_GLOBS = ("*.log",)

API = "https://api.vercel.com"

def api_headers(extra=None):
    h = {"Authorization": f"Bearer {TOKEN}"}
    if extra: h.update(extra)
    return h

def list_files():
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith(".")]
        for fn in filenames:
            if fn in SKIP_FILES: continue
            if any(pathlib.Path(fn).match(g) for g in SKIP_FILE_GLOBS): continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT)
            # normalize to forward slashes
            rel = rel.replace(os.sep, "/")
            # skip large binary files > 5MB (we'll keep seed.db)
            if os.path.getsize(full) > 5_000_000: continue
            out.append((full, rel))
    return out

def upload_file(full_path, rel_path):
    with open(full_path, "rb") as f: content = f.read()
    size = len(content)
    sha = hashlib.sha1(content).hexdigest()
    # POST /v3/files with x-vercel-digest header (SHA1 of content)
    req = urllib.request.Request(
        f"{API}/v3/files?teamId={TEAM_ID}",
        method="POST",
        data=content,
        headers=api_headers({
            "Content-Type": "application/octet-stream",
            "x-vercel-digest": sha,
        }),
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as res:
            body = json.loads(res.read())
            # v3 returns the file metadata including the digest we sent
            return (rel_path, sha, size, False)
    except urllib.error.HTTPError as e:
        if e.code == 409:
            # Already uploaded (deduplicated by sha)
            return (rel_path, sha, size, True)
        print(f"  ! POST {rel_path} ({size}B): {e.code} {e.reason}")
        try: print(f"    body: {e.read().decode()[:500]}")
        except: pass
        return None
    except Exception as e:
        print(f"  ! POST {rel_path}: {e}")
        return None

def main():
    print("[1/4] Collecting files...")
    files = list_files()
    total_size = sum(os.path.getsize(f) for f, _ in files)
    print(f"  Found {len(files)} files, {total_size/1024:.1f}KB total")

    print("[2/4] Uploading files to Vercel...")
    manifest = []
    uploaded = 0
    skipped = 0
    failed = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futures = {ex.submit(upload_file, f, r): r for f, r in files}
        for fut in concurrent.futures.as_completed(futures):
            r = fut.result()
            if r is None:
                failed += 1
                continue
            rel, sha, size, existed = r
            manifest.append({"file": rel, "sha": sha, "size": size})
            if existed: skipped += 1
            else: uploaded += 1
            if (uploaded + skipped + failed) % 20 == 0:
                print(f"  Progress: {uploaded+skipped+failed}/{len(files)} (uploaded={uploaded}, cached={skipped}, failed={failed})")
    print(f"  Done: {uploaded} uploaded, {skipped} cached, {failed} failed")

    if failed:
        print(f"!! {failed} files failed to upload. Aborting.")
        return 1

    print("[3/4] Creating deployment...")
    payload = {
        "name": PROJECT,
        "project": PROJECT,
        "target": "production",
        "files": manifest,
        "projectSettings": {
            "framework": "nextjs",
            "buildCommand": None,
            "devCommand": None,
            "installCommand": None,
            "outputDirectory": None,
            "rootDirectory": None,
        },
        "meta": {
            "source": "creed-crm-v2-ai-native",
            "description": "Creed CRM v2 — AI-native sales OS with Next.js 16, GLM-4.6, Prisma",
        },
    }
    req = urllib.request.Request(
        f"{API}/v13/deployments?teamId={TEAM_ID}",
        method="POST",
        data=json.dumps(payload).encode(),
        headers=api_headers({"Content-Type": "application/json"}),
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            deploy = json.loads(res.read())
    except urllib.error.HTTPError as e:
        print(f"  ! Deployment creation failed: {e.code}")
        try: print(f"    body: {e.read().decode()[:2000]}")
        except: pass
        return 1

    deploy_id = deploy.get("id") or deploy.get("uid")
    deploy_url = deploy.get("url")
    print(f"  ✓ Deployment created: id={deploy_id}")
    print(f"  ✓ URL: https://{deploy_url}")

    print("[4/4] Waiting for build to complete...")
    ready_state = deploy.get("readyState", "QUEUED")
    last_status = None
    elapsed = 0
    while ready_state in ("QUEUED", "BUILDING", "INITIALIZING"):
        time.sleep(8)
        elapsed += 8
        req = urllib.request.Request(
            f"{API}/v13/deployments/{deploy_id}?teamId={TEAM_ID}",
            headers=api_headers(),
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                d = json.loads(res.read())
                ready_state = d.get("readyState", ready_state)
                status = d.get("status")
                if ready_state != last_status:
                    print(f"  [{elapsed}s] {ready_state} {('status=' + str(status)) if status else ''}")
                    last_status = ready_state
        except Exception as e:
            print(f"  ! poll error: {e}")
        if elapsed > 600:
            print("  ! Timeout waiting for build (10 min)")
            break

    if ready_state == "READY":
        print(f"\n✓ DEPLOYMENT READY")
        print(f"  URL: https://{deploy_url}")
        # Get alias URLs
        req = urllib.request.Request(
            f"{API}/v13/deployments/{deploy_id}/aliases?teamId={TEAM_ID}",
            headers=api_headers(),
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                aliases = json.loads(res.read()).get("aliases", [])
                for a in aliases:
                    print(f"  Alias: https://{a.get('alias')}")
        except: pass
        return 0
    else:
        print(f"\n✗ Deployment did not become READY. Final state: {ready_state}")
        # Fetch build logs
        req = urllib.request.Request(
            f"{API}/v13/deployments/{deploy_id}/events?builds=1&types=warning&types=error&teamId={TEAM_ID}",
            headers=api_headers(),
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                events = json.loads(res.read())
                for e in events.get("events", [])[-20:]:
                    print(f"  [{e.get('type')}] {e.get('text') or e.get('payload', {}).get('text', '')}")
        except Exception as e:
            print(f"  ! couldn't fetch logs: {e}")
        return 1

if __name__ == "__main__":
    sys.exit(main())
