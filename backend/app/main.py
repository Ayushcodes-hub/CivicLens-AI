import os
import asyncio
from datetime import datetime, timezone
from contextlib import asynccontextmanager

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.database import db
from app.congress import (
    api_get, get_congresses, get_bills, get_bill,
    get_bill_collection, get_members, get_member,
    get_house_votes, get_house_vote, extract_bill,
    classify_status, BILL_TYPES
)
from app.ai import ask, analyze, MODEL
from app.presidents import president_on

scheduler = AsyncIOScheduler()
sync_lock = asyncio.Lock()

def save_bill(row):
    return db().table("bills").upsert(
        row,
        on_conflict="congress,bill_type,bill_number"
    ).execute()

async def retrieve_bill(congress, bill_type, number):
    detail = await get_bill(congress, bill_type, number)
    raw = detail.get("bill", {})
    row = extract_bill(raw, congress)

    actions_data = await get_bill_collection(
        congress, bill_type, number, "actions"
    )
    summaries_data = await get_bill_collection(
        congress, bill_type, number, "summaries"
    )
    subjects_data = await get_bill_collection(
        congress, bill_type, number, "subjects"
    )
    cosponsors_data = await get_bill_collection(
        congress, bill_type, number, "cosponsors"
    )
    related_data = await get_bill_collection(
        congress, bill_type, number, "relatedbills"
    )

    actions = actions_data.get("actions", [])
    summaries = summaries_data.get("summaries", [])
    subjects = subjects_data.get("subjects", {})
    cosponsors = cosponsors_data.get("cosponsors", [])
    related = related_data.get("relatedBills", [])

    row["cosponsors"] = cosponsors
    row["policy_areas"] = subjects
    row["raw_data"] = raw
    row["status"] = classify_status(actions)

    save_bill(row)
    saved = (
        db().table("bills").select("*")
        .eq("congress", congress)
        .eq("bill_type", bill_type)
        .eq("bill_number", number)
        .limit(1).execute()
    )
    record = saved.data[0]

    for action in actions:
        db().table("bill_actions").upsert({
            "bill_id": record["id"],
            "action_date": action.get("actionDate"),
            "action_text": action.get("text", ""),
            "raw_data": action
        }, on_conflict="bill_id,action_date,action_text").execute()

    return record, actions, summaries, subjects, related

async def sync_congress_data(congress, max_pages=1):
    if sync_lock.locked():
        return {"status": "sync_already_running"}

    async with sync_lock:
        processed = 0
        errors = []
        offset = 0

        for page in range(max_pages):
            data = await get_bills(congress, offset, 250)
            await asyncio.sleep(1.0)
            items = data.get("bills", [])
            if not items:
                break

            batch = [extract_bill(x, congress) for x in items]
            keep = ("congress", "bill_type", "bill_number", "title", "origin_chamber",
                    "latest_action_date", "latest_action", "official_url", "last_synced_at")
            batch = [{k: r[k] for k in keep} for r in batch]; [r.update(status=stage(r["latest_action"])) for r in batch]
            if batch:
                db().table("bills").upsert(
                    batch,
                    on_conflict="congress,bill_type,bill_number"
                ).execute()

            processed += len(batch)
            offset += len(items)

            pagination = data.get("pagination", {})
            total = pagination.get("count")

            if len(items) < 250:
                break
            if total is not None and offset >= total:
                break

        return {
            "status": "completed",
            "congress": congress,
            "processed": processed,
            "pages": page + 1 if max_pages else 0,
            "errors": errors,
            "completed_at": datetime.now(timezone.utc).isoformat()
        }

async def background_sync():
    try:
        current = int(os.getenv("DEFAULT_CONGRESS", "119"))
        await sync_congress_data(current, 1)
    except Exception as exc:
        print("Background sync error:", str(exc))

@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(
        background_sync,
        "interval",
        minutes=int(os.getenv("SYNC_INTERVAL_MINUTES", "5")),
        id="congress-live-sync",
        max_instances=1,
        replace_existing=True
    )
    scheduler.start()
    yield
    scheduler.shutdown(wait=False)

app = FastAPI(
    title="CivicLens AI",
    version="1.0.0",
    lifespan=lifespan
)

origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

class ChatRequest(BaseModel):
    question: str
    congress: int | None = None
    bill_id: str | None = None
    history: list[dict] = []

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "CivicLens AI",
        "api": "Congress.gov v3",
        "time": datetime.now(timezone.utc).isoformat()
    }

@app.get("/api/congress")
async def congress_list():
    return await get_congresses()

@app.get("/api/bills")
def bills(
    congress: int | None = None,
    status: str | None = None,
    bill_type: str | None = None,
    chamber: str | None = None,
    sponsor: str | None = None,
    party: str | None = None,
    state: str | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100)
):
    query = db().table("bills").select("*")

    if congress:
        query = query.eq("congress", congress)
    if status and status != "all":
        query = query.eq("status", status)
    if bill_type and bill_type != "all":
        query = query.eq("bill_type", bill_type)
    if chamber and chamber != "all":
        query = query.eq("origin_chamber", chamber)
    if sponsor:
        query = query.ilike("sponsor_name", f"%{sponsor}%")
    if party and party != "all":
        query = query.eq("sponsor_party", party)
    if state and state != "all":
        query = query.eq("sponsor_state", state)
    if search:
        query = query.ilike("title", f"%{search}%")

    start = (page - 1) * limit
    result = query.order(
        "latest_action_date", desc=True
    ).range(start, start + limit - 1).execute()

    return result.data

@app.get("/api/bills/{congress}/{bill_type}/{number}")
async def bill_detail(congress: int, bill_type: str, number: int):
    try:
        record, actions, summaries, subjects, related = (
            await retrieve_bill(congress, bill_type.lower(), number)
        )
        return {
            "bill": record,
            "actions": actions,
            "summaries": summaries,
            "subjects": subjects,
            "related_bills": related
        }
    except Exception as exc:
        raise HTTPException(502, str(exc))

@app.post("/api/sync/{congress}")
async def sync(congress: int, max_pages: int = Query(1, ge=1, le=500)):
    try:
        return await sync_congress_data(congress, max_pages)
    except Exception as exc:
        raise HTTPException(502, str(exc))

@app.post("/api/sync-all")
async def sync_all(
    start_congress: int = 1,
    end_congress: int = 119,
    max_pages_per_congress: int = 100
):
    if start_congress < 1 or end_congress < start_congress:
        raise HTTPException(400, "Invalid Congress range")

    results = []
    for number in range(start_congress, end_congress + 1):
        try:
            result = await sync_congress_data(
                number, max_pages_per_congress
            )
            results.append(result)
        except Exception as exc:
            results.append({
                "congress": number,
                "status": "error",
                "error": str(exc)
            })
    return {"results": results}

@app.get("/api/members/{congress}")
async def members(congress: int, offset: int = 0):
    return await get_members(congress, offset)

@app.get("/api/members/detail/{bioguide_id}")
async def member_detail(bioguide_id: str):
    return await get_member(bioguide_id)

@app.get("/api/house-votes/{congress}/{session}")
async def house_votes(congress: int, session: int, offset: int = 0):
    return await get_house_votes(congress, session, offset)

@app.get("/api/house-votes/{congress}/{session}/{number}")
async def house_vote_detail(congress: int, session: int, number: int):
    return await get_house_vote(congress, session, number)

@app.get("/api/analysis/{congress}/{bill_type}/{number}")
async def bill_analysis(congress: int, bill_type: str, number: int):
    try:
        record, actions, summaries, subjects, related = (
            await retrieve_bill(congress, bill_type.lower(), number)
        )

        existing = (
            db().table("bill_analyses").select("*")
            .eq("bill_id", record["id"])
            .eq("analysis_type", f"v3-{record.get('latest_action_date')}")
            .limit(1).execute()
        )
        president = president_on(record.get("latest_action_date"))
        if existing.data:
            result = existing.data[0]["analysis"]
        else:
            result = await asyncio.to_thread(
                analyze, record, actions, summaries, subjects, related, president
            )
            if not result.get("error"):
                db().table("bill_analyses").upsert({
                    "bill_id": record["id"],
                    "analysis_type": f"v3-{record.get('latest_action_date')}",
                    "model": MODEL,
                    "analysis": result
                }, on_conflict="bill_id,analysis_type").execute()

        return {
            "analysis": result,
            "president_on_latest_action_date": president,
            "official_url": record.get("official_url")
        }
    except Exception as exc:
        raise HTTPException(502, str(exc))

@app.post("/api/ai/ask")
async def ai_chat(request: ChatRequest):
    context = {"question_scope": request.congress}

    if request.bill_id:
        selected = (
            db().table("bills").select("*")
            .eq("id", request.bill_id).limit(1).execute()
        )
        context["selected_bill"] = (
            selected.data[0] if selected.data else None
        )

    if request.congress:
        result = (
            db().table("bills").select("*")
            .eq("congress", request.congress)
            .order("latest_action_date", desc=True)
            .limit(30).execute()
        )
        context["selected_congress_records"] = result.data

    stop = {"what", "which", "when", "where", "about", "this", "that", "with", "from",
            "were", "have", "does", "bill", "bills", "congress", "legislation", "find",
            "compare", "president", "sign", "signed", "law", "previous", "into"}
    words = [
        w.strip(".,?!:;()")
        for w in request.question.split()
        if len(w.strip(".,?!:;()")) >= 4
        and w.strip(".,?!:;()").lower() not in stop
    ][:3]

    matches = []
    for word in words:
        result = (
            db().table("bills").select("*")
            .ilike("title", f"%{word}%")
            .order("latest_action_date", desc=True)
            .limit(10).execute()
        )
        matches.extend(result.data)

    unique = {x["id"]: x for x in matches if x.get("id")}
    context["historical_bill_matches"] = list(unique.values())[:20]

    # Retrieve cached AI research for the selected bill when available.
    if request.bill_id:
        analysis = (
            db().table("bill_analyses").select("*")
            .eq("bill_id", request.bill_id)
            .limit(1).execute()
        )
        context["existing_analysis"] = (
            analysis.data[0] if analysis.data else None
        )

    try:
        context = {"congress_facts": await facts(request.congress), "live": await live_context(request.congress, request.question), **context}; answer = await asyncio.to_thread(ask, request.question, context, request.history)
    except Exception as exc:
        raise HTTPException(502, f"AI request failed: {exc}")

    sources = []
    for item in (
        context.get("selected_congress_records", [])
        + context.get("historical_bill_matches", [])
    ):
        sources.append({
            "title": item.get("title"),
            "url": item.get("official_url"),
            "congress": item.get("congress"),
            "bill_type": item.get("bill_type"),
            "bill_number": item.get("bill_number")
        })

    return {"answer": answer, "sources": sources}

@app.get("/api/statistics/{congress}")
def statistics(congress: int):
    rows = []
    while True:
        chunk = (db().table("bills").select("status,bill_type,origin_chamber,sponsor_party")
                 .eq("congress", congress).order("id")
                 .range(len(rows), len(rows) + 999).execute()).data
        rows.extend(chunk)
        if len(chunk) < 1000:
            break

    statuses = {}
    types = {}
    chambers = {}
    parties = {}

    for row in rows:
        for key, field in [
            (statuses, "status"),
            (types, "bill_type"),
            (chambers, "origin_chamber"),
            (parties, "sponsor_party")
        ]:
            value = row.get(field) or "unknown"
            key[value] = key.get(value, 0) + 1

    return {
        "congress": congress,
        "total": len(rows),
        "statuses": statuses,
        "bill_types": types,
        "chambers": chambers,
        "sponsor_parties": parties
    }


# TRACKER-V2
def stage(text):
    t = (text or "").lower()
    for key, words in (
        ("enacted", ("became public law", "became private law", "signed by president")),
        ("vetoed", ("vetoed", "veto message")),
        ("passed_both", ("presented to the president",)),
        ("passed_house", ("received in the senate", "passed house", "passed/agreed to in house", "on passage passed")),
        ("passed_senate", ("received in the house", "passed senate", "passed/agreed to in senate")),
        ("in_committee", ("referred to",)),
        ("introduced", ("introduced",))):
        if any(w in t for w in words):
            return key
    return "in_progress"

_cache = {}
async def cached(path, params=None, ttl=60):
    key = (path, str(params))
    now = datetime.now().timestamp()
    if key not in _cache or now - _cache[key][0] > ttl:
        _cache[key] = (now, await retry(path, params))
    return _cache[key][1]

async def pages(path, name, limit_pages=4, extra=None):
    out = []
    for i in range(limit_pages):
        d = await cached(path, {"limit": 250, "offset": i * 250, **(extra or {})})
        got = d.get(name, [])
        out += got
        if len(got) < 250:
            break
    return out

def row(b):
    a = b.get("latestAction") or {}
    return {"type": str(b.get("type") or "").lower(), "number": b.get("number"),
            "title": b.get("title"), "action": a.get("text"), "date": a.get("actionDate"),
            "time": a.get("actionTime"), "stage": stage(a.get("text"))}

def newest(items):
    return sorted({(x["type"], x["number"]): x for x in items}.values(), key=lambda x: (x["date"] or "", x["time"] or ""), reverse=True)

@app.get("/api/tracker/{congress}")
async def tracker(congress: int):
    bills = await pages(f"bill/{congress}", "bills", 6, {"sort": "updateDate desc"})
    moved = ("passed_house", "passed_senate", "passed_both", "enacted", "vetoed")
    return await timed(congress, newest([x for x in map(row, bills) if x["stage"] in moved] + await laws(congress) + await vetoes(congress)))

@app.get("/api/laws/{congress}")
async def laws(congress: int):
    items = await pages(f"law/{congress}", "bills")
    return newest([{**row(b), "stage": "enacted"} for b in items])

async def facts(congress):
    out = []
    for c in ([congress, congress - 1] if congress else []):
        d = await cached(f"law/{c}", {"limit": 1})
        start = 1789 + 2 * (c - 1)
        out.append({"congress": c, "years": f"{start}-{start + 2}",
                    "laws_recorded": d.get("pagination", {}).get("count")})
    return out

@app.get("/api/roster/{congress}")
async def roster(congress: int):
    items = await pages(f"member/congress/{congress}", "members", 4, {"currentMember": "false"})
    out = []
    for m in items:
        terms = (m.get("terms") or {}).get("item") or [{}]
        out.append({"id": m.get("bioguideId"), "name": m.get("name"), "party": m.get("partyName"),
                    "state": m.get("state"), "photo": (m.get("depiction") or {}).get("imageUrl"),
                    "chamber": "Senate" if "Senate" in str(terms[-1].get("chamber")) else "House"})
    return sorted(out, key=lambda x: x["name"] or "")

@app.get("/api/scorecard/{congress}/{bioguide}")
async def scorecard(congress: int, bioguide: str, chamber: str = "House"):
    items = await pages(f"member/{bioguide}/sponsored-legislation", "sponsoredLegislation")
    mine = [row(b) for b in items if b.get("congress") == congress and b.get("type")]
    passed = [x for x in mine if x["stage"] in ("passed_house", "passed_senate", "passed_both", "enacted")]
    laws_n = sum(x["stage"] == "enacted" for x in mine)
    co = await cached(f"member/{bioguide}/cosponsored-legislation", {"limit": 1})
    votes = None
    if chamber == "House" and congress in (118, 119):
        calls = []
        for session in (2, 1):
            calls += [(session, v.get("rollCallNumber")) for v in
                      await pages(f"house-vote/{congress}/{session}", "houseRollCallVotes")]
        calls = sorted(calls, reverse=True)[:20]
        cast = []
        for session, n in calls:
            d = await cached(f"house-vote/{congress}/{session}/{n}/members", {"limit": 250}, 3600)
            box = d.get("houseRollCallVoteMemberVotes", {})
            found = box.get("results", [])
            if len(found) == 250:
                more = await cached(f"house-vote/{congress}/{session}/{n}/members", {"limit": 250, "offset": 250}, 3600)
                found = found + more.get("houseRollCallVoteMemberVotes", {}).get("results", [])
            cast += [r.get("voteCast") for r in found
                     if (r.get("bioguideID") or r.get("bioguideId")) == bioguide]
        if cast:
            votes = {"checked": len(cast), "voted": sum(v != "Not Voting" for v in cast)}
    return {"sponsored": len(mine), "passed": len(passed), "laws": laws_n,
            "rate": round(100 * laws_n / len(mine), 1) if mine else 0,
            "cosponsored_career": co.get("pagination", {}).get("count"),
            "votes": votes, "recent": newest(mine)[:15]}
# LIVE-V3
from fastapi.responses import RedirectResponse

@app.get("/")
def home():
    return RedirectResponse("http://127.0.0.1:5173")

async def timed(congress, items):
    async def one(x):
        try:
            d = await cached(f"bill/{congress}/{x['type']}/{x['number']}/actions", {"limit": 50})
            for a in d.get("actions", []):
                if (a.get("actionDate") == x["date"] and a.get("actionTime")
                        and stage(a.get("text")) == x["stage"]):
                    x["time"] = a["actionTime"]
                    break
        except Exception:
            pass
    await asyncio.gather(*(one(x) for x in items[:25]))
    return newest(items)
# HUB-V4
import re

class Ask(BaseModel):
    text: str

async def bill_info(c, t, n):
    base = f"bill/{c}/{t}/{n}"
    d = await cached(base)
    out = {"bill": d.get("bill")}
    for name in ("actions", "summaries", "committees"):
        out[name] = (await cached(f"{base}/{name}", {"limit": 100})).get(name, [])
    return out

async def live_context(c, question):
    if not c:
        return None
    moved = await tracker(c)
    out = {"newest_movement": moved[:12], "note": "Recent sample only, not every bill"}
    hit = re.search(r"\b(hjres|sjres|hr|s)\s*\.?\s*(\d+)\b", question.lower().replace("h.r.", "hr"))
    if hit:
        out = {"named_bill": await bill_info(c, hit[1], hit[2]), **out}
    return out

async def run_ai(instruction, context, text):
    from app.ai import complete, pack, SYSTEM
    try:
        return await asyncio.to_thread(complete, [
            {"role": "system", "content": SYSTEM + "\n" + instruction},
            {"role": "user", "content": pack(context) + "\n\nREQUEST:\n" + text[:1500]}])
    except Exception as exc:
        raise HTTPException(502, f"AI request failed: {exc}")

@app.post("/api/ai/bill/{c}/{t}/{n}")
async def ask_bill(c: int, t: str, n: int, body: Ask):
    info = await bill_info(c, t, n)
    info["today"] = datetime.now(timezone.utc).date().isoformat()
    return {"answer": await run_ai(
        "Say where the bill is now and the next step. If asked why it stalled, state only recorded "
        "reasons; otherwise say no official reason is recorded. Plain text, under 200 words.",
        info, body.text)}

@app.post("/api/ai/letter")
async def letter(body: Ask):
    return {"answer": await run_ai(
        "Draft a short, polite constituent letter. Use only what the user wrote. Leave [your name] "
        "and [your address] blank. Plain text.", {}, body.text)}

@app.get("/api/session/{c}")
async def session(c: int):
    return (await cached(f"congress/{c}")).get("congress", {}).get("sessions", [])

@app.get("/api/member/{bioguide}")
async def member_info(bioguide: str):
    return (await cached(f"member/{bioguide}")).get("member", {})
# TEXT-V5
import html, httpx

@app.get("/api/text/{c}/{t}/{n}")
async def full_text(c: int, t: str, n: int):
    d = await cached(f"bill/{c}/{t}/{n}/text")
    versions = sorted(d.get("textVersions", []), key=lambda v: v.get("date") or "", reverse=True)
    urls = [f["url"] for v in versions for f in v.get("formats", []) if f.get("type") == "Formatted Text"]
    if not urls or not urls[0].startswith("https://www.congress.gov/"):
        return {"text": "No readable text has been published yet."}
    async with httpx.AsyncClient(timeout=60, follow_redirects=True) as h:
        r = await h.get(urls[0])
    if r.status_code != 200:
        return {"text": "Congress.gov did not allow the text to load. Please try again later."}
    return {"text": html.unescape(re.sub(r"<[^>]+>", "", r.text)).strip()[:200000]}

# FIND-V6
import json

async def retry(path, params):
    for attempt in range(3):
        try:
            return await api_get(path, params)
        except httpx.TransportError:
            if attempt == 2:
                raise
            await asyncio.sleep(2 * (attempt + 1))

@app.exception_handler(httpx.HTTPError)
async def upstream_error(request, exc):
    from fastapi.responses import JSONResponse
    return JSONResponse({"detail": "Congress.gov did not answer. Please try again."}, status_code=502)

async def find_bills(c, q):
    from app.ai import complete
    plan = {}
    try:
        plan = json.loads(await asyncio.to_thread(complete, [{"role": "user", "content":
            f"Someone is looking for a bill in US Congress {c}. Description: {q[:300]}\n"
            'Return JSON: {"words": [up to 6 words likely in its official title], '
            '"bills": [up to 3 likely {"type": "hr or s", "number": 1}]}'}],
            response_format={"type": "json_object"}))
    except Exception:
        pass
    words = {str(w).lower() for w in plan.get("words", []) if len(str(w)) > 2}
    words |= {w for w in re.findall(r"[a-z]{4,}", q.lower()) if w not in ("bill", "about", "that", "with")}
    guesses = [(g.get("type"), g.get("number")) for g in plan.get("bills", [])]
    guesses = re.findall(r"\b(hjres|sjres|hr|s)\s*(\d+)\b", q.lower().replace(".", "")) + guesses
    found = []
    for t, n in guesses[:4]:
        try:
            b = (await cached(f"bill/{c}/{str(t).lower()}/{int(n)}")).get("bill")
            if b and (any(w in b.get("title", "").lower() for w in words) or str(n) in q):
                found.append(row(b))
        except Exception:
            pass
    pool = []
    try:
        pool = [row(b) for b in await pages(f"law/{c}", "bills")]
    except Exception:
        pass
    for w in list(words)[:4]:
        try:
            data = db().table("bills").select("*").eq("congress", c).ilike("title", f"%{w}%").limit(20).execute().data
            pool += [{"type": x["bill_type"], "number": x["bill_number"], "title": x["title"],
                      "stage": x.get("status"), "date": x.get("latest_action_date"),
                      "action": x.get("latest_action")} for x in data]
        except Exception:
            pass
    score = lambda x: sum(w in (x["title"] or "").lower() for w in words)
    found += sorted([x for x in pool if score(x)], key=score, reverse=True)
    unique = {}
    for x in found:
        unique.setdefault((x["type"], str(x["number"])), {**x, "c": c})
    return list(unique.values())[:8]

@app.get("/api/find/{c}")
async def find(c: int, q: str):
    return await find_bills(c, q)

class Chat(BaseModel):
    text: str
    c: int
    mode: str = "Simple"
    history: list = []

@app.post("/api/chat")
async def chat(body: Chat):
    matches = await find_bills(body.c, body.text)
    context = {"congress": await facts(body.c), "matching_bills": matches}
    if matches:
        x = matches[0]
        try:
            context["best_match_detail"] = await bill_info(body.c, x["type"], x["number"])
        except Exception:
            pass
    context["earlier_chat"] = [str(h.get("content"))[:500] for h in body.history[-4:]]
    style = {"Simple": "Explain for a beginner.", "Detailed": "Give a thorough, organised answer.",
             "Both sides": "Give the best case for and against, without choosing."}.get(body.mode, "")
    answer = await run_ai(style + " Name the bill you matched and say if the match is uncertain. You may add "
        "well known background if you start that paragraph with 'From general knowledge:'.", context, body.text)
    return {"answer": answer, "sources": matches[:4]}

@app.post("/api/rule")
async def rule(body: Ask):
    return {"answer": await run_ai("Explain what this congressional chamber rule covers in plain words with one "
        "example. Say that the official text is the authority. Under 150 words.", {}, body.text)}

# CL-START
from app.ai import govinfo

@app.get("/api/find")
def find_bills(q: str = Query(..., min_length=2, max_length=200)):
    return govinfo(q, "BILLS OR PLAW OR STATUTE", 12)

@app.get("/api/rules")
def find_rules(q: str = Query(..., min_length=2, max_length=200)):
    return govinfo(q, "HMAN OR SMAN OR CDOC", 12)
# CL-END

# CL2-START
async def find_bills(c, q):
    from app.ai import complete
    low = q.lower().replace(".", "")
    year = re.search(r"\b(19[5-9]\d|20\d\d)\b", low)
    if year:
        c = (int(year.group()) - 1789) // 2 + 1

    async def quick(job, seconds, empty):
        try:
            return await asyncio.wait_for(job, seconds)
        except Exception:
            return empty

    prompt = (f"Bill search in US Congress {c}: {q[:300]}\n"
              'Return JSON: {"words": [up to 5 official title words], "bills": [up to 3 of {"type": "hr or s", "number": 1}]}')
    ask_ai = asyncio.to_thread(complete, [{"role": "user", "content": prompt}], response_format={"type": "json_object"})
    raw, laws = await asyncio.gather(quick(ask_ai, 6, "{}"), quick(pages(f"law/{c}", "bills"), 12, []))
    try:
        plan = json.loads(raw)
    except Exception:
        plan = {}
    skip = ("bill", "about", "that", "with")
    words = {w for w in re.findall(r"[a-z]{3,}", low) if w not in skip + ("act", "the", "for")}
    words |= {str(w).lower() for w in plan.get("words", []) if len(str(w)) > 2 and str(w).lower() not in ("act", "the")}
    guesses = re.findall(r"\b(hjres|sjres|hr|s)\s*(\d+)\b", low)
    guesses += [(g.get("type"), g.get("number")) for g in plan.get("bills", []) if isinstance(g, dict)]

    async def one(t, n):
        data = await cached(f"bill/{c}/{str(t).lower()}/{int(n)}")
        return row(data["bill"])

    direct = await asyncio.gather(*[quick(one(t, n), 6, None) for t, n in guesses[:4]])
    score = lambda x: sum(w in (x["title"] or "").lower() for w in words)
    found = [x for x in direct if x and (score(x) or str(x["number"]) in low)]
    found += sorted([x for x in map(row, laws) if score(x)], key=score, reverse=True)
    unique = {}
    for x in found:
        unique.setdefault((x["type"], str(x["number"])), {**x, "c": c})
    return sorted(unique.values(), key=score, reverse=True)[:9]
# CL2-END

VETOED = {119: [("hr", 131), ("hr", 504)]}

async def vetoes(c):
    out = []
    for t, n in VETOED.get(c, []):
        data = await cached(f"bill/{c}/{t}/{n}", ttl=3600)
        out.append({**row(data["bill"]), "stage": "vetoed"})
    return out
# CL4-START
import csv, io
_jobs, _votes = {}, {}

async def cached(path, params=None, ttl=60):
    key = (path, str(params))
    async def fetch():
        _cache[key] = (datetime.now().timestamp(), await retry(path, params))
    if key not in _cache:
        await fetch()
    elif datetime.now().timestamp() - _cache[key][0] > max(ttl, 600) and key not in _jobs:
        _jobs[key] = asyncio.create_task(fetch())
        _jobs[key].add_done_callback(lambda t: (_jobs.pop(key, None), t.exception()))
    return _cache[key][1]

async def pages(path, name, limit_pages=4, extra=None):
    data = await asyncio.gather(*[cached(path, {"limit": 250, "offset": i * 250, **(extra or {})}) for i in range(limit_pages)])
    return [x for d in data for x in d.get(name, [])]

@app.get("/api/ideology/{c}/{bioguide}")
async def ideology(c: int, bioguide: str):
    if c not in _votes:
        async with httpx.AsyncClient(timeout=30, follow_redirects=True) as h:
            r = await h.get(f"https://voteview.com/static/data/out/members/HS{c:03d}_members.csv")
        if r.status_code != 200:
            raise HTTPException(502, "Voteview scores are unavailable right now.")
        _votes[c] = list(csv.DictReader(io.StringIO(r.text)))
    me = next((x for x in _votes[c] if x.get("bioguide_id") == bioguide and x.get("nominate_dim1")), None)
    if not me:
        return {"score": None}
    s = float(me["nominate_dim1"])
    peers = [float(x["nominate_dim1"]) for x in _votes[c] if x["chamber"] == me["chamber"] and x.get("nominate_dim1")]
    size = "near the center" if abs(s) < 0.2 else ("moderately " if abs(s) < 0.45 else "strongly ") + ("conservative" if s > 0 else "liberal")
    return {"score": s, "label": size, "percent": round(100 * sum(p < s for p in peers) / len(peers))}

class MemberQ(BaseModel):
    text: str

@app.post("/api/ai/member/{c}/{bioguide}")
async def ask_member(c: int, bioguide: str, body: MemberQ):
    from app.ai import complete
    info = (await cached(f"member/{bioguide}")).get("member", {})
    bills = (await cached(f"member/{bioguide}/sponsored-legislation", {"limit": 40})).get("sponsoredLegislation", [])
    records = json.dumps({"member": info, "sponsored": [b.get("title") for b in bills]}, default=str)[:9000]
    rules = ("Answer neutrally in plain words using only these records about one member of Congress. "
             "Do not invent positions, motives or future plans. If the records do not say, say so.")
    answer = await asyncio.to_thread(complete, [{"role": "system", "content": rules},
        {"role": "user", "content": f"{records}\n\nQuestion: {body.text[:500]}"}])
    return {"answer": answer}
# CL4-END

# CL6-START
_vv = {}

async def voteview(kind, c):
    if (kind, c) not in _vv:
        async with httpx.AsyncClient(timeout=60, follow_redirects=True) as h:
            r = await h.get(f"https://voteview.com/static/data/out/{kind}/HS{c:03d}_{kind}.csv")
        if r.status_code != 200:
            raise HTTPException(502, "Voteview data is unavailable right now.")
        _vv[(kind, c)] = list(csv.DictReader(io.StringIO(r.text)))
    return _vv[(kind, c)]

@app.get("/api/record/{c}/{bioguide}")
async def record(c: int, bioguide: str):
    members, votes, rolls = await asyncio.gather(*[voteview(k, c) for k in ("members", "votes", "rollcalls")])
    me = next((x for x in members if x.get("bioguide_id") == bioguide), None)
    if not me:
        raise HTTPException(404, "No voting record published for this member.")
    party = {x["icpsr"] for x in members if x["party_code"] == me["party_code"] and x["icpsr"] != me["icpsr"]}
    pres = {x["icpsr"] for x in members if x["chamber"] == "President"}
    def side(v):
        n = int(float(v))
        return "Yea" if 1 <= n <= 3 else "Nay" if 4 <= n <= 6 else "Missed" if n == 9 else "Present" if n in (7, 8) else None
    mine, tally, boss = {}, {}, {}
    for v in votes:
        if v["chamber"] != me["chamber"] and v["icpsr"] not in pres:
            continue
        n, s = v["rollnumber"], side(v["cast_code"])
        if v["icpsr"] in pres:
            if v["chamber"] in (me["chamber"], "President") and s in ("Yea", "Nay"):
                boss[n] = s
        elif v["icpsr"] == me["icpsr"] and s:
            mine[n] = s
        elif v["icpsr"] in party and s in ("Yea", "Nay"):
            tally.setdefault(n, {"Yea": 0, "Nay": 0})[s] += 1
    def agree(other):
        both = [n for n, s in mine.items() if s in ("Yea", "Nay") and n in other]
        return round(100 * sum(mine[n] == other[n] for n in both) / len(both)) if len(both) >= 10 else None
    major = {n: max(t, key=t.get) for n, t in tally.items() if t["Yea"] != t["Nay"]}
    info = {x["rollnumber"]: x for x in rolls if x["chamber"] == me["chamber"]}
    recent = []
    for n in sorted(mine, key=int, reverse=True)[:60]:
        x = info.get(n, {})
        recent.append({"roll": n, "cast": mine[n], "date": x.get("date"), "bill": x.get("bill_number") or "",
                       "text": x.get("vote_desc") or x.get("vote_question") or "No description published"})
    return {"total": len(mine), "missed": sum(s == "Missed" for s in mine.values()),
            "voted": sum(s in ("Yea", "Nay") for s in mine.values()),
            "party": agree(major) if me["party_code"] in ("100", "200") else None, "president": agree(boss), "recent": recent}
# CL6-END
