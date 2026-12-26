import os
import httpx
from datetime import datetime, timezone

BASE = "https://api.congress.gov/v3"
API_KEY = os.getenv("CONGRESS_API_KEY")

BILL_TYPES = [
    "hr", "s", "hjres", "sjres",
    "hconres", "sconres", "hres", "sres"
]

async def api_get(path, params=None):
    if not API_KEY:
        raise RuntimeError("CONGRESS_API_KEY is not configured")

    query = {
        "api_key": API_KEY,
        "format": "json",
        **(params or {})
    }

    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.get(
            f"{BASE}/{path.lstrip('/')}",
            params=query
        )
        response.raise_for_status()
        return response.json()

async def paginated(path, limit=250, max_pages=1, extra=None):
    results = []
    offset = 0

    for _ in range(max_pages):
        params = {
            "limit": min(limit, 250),
            "offset": offset,
            **(extra or {})
        }
        data = await api_get(path, params)
        key = next(
            (k for k, v in data.items() if isinstance(v, dict)
             and isinstance(v.get("count"), (int, float))),
            None
        )
        # Congress.gov response objects have a named collection.
        collection = None
        for k, v in data.items():
            if isinstance(v, dict):
                for child, value in v.items():
                    if isinstance(value, list):
                        collection = value
                        break
            if collection is not None:
                break

        if not collection:
            break

        results.extend(collection)
        offset += len(collection)

        total = data.get("pagination", {}).get("count")
        if total is None:
            for value in data.values():
                if isinstance(value, dict) and "count" in value:
                    total = value.get("count")
                    break

        if len(collection) < limit:
            break
        if total is not None and offset >= total:
            break

    return results

async def get_congresses():
    return await api_get("congress", {"limit": 250})

async def get_bills(congress, offset=0, limit=250):
    return await api_get(
        f"bill/{congress}",
        {"limit": min(limit, 250), "offset": offset,
         "sort": "updateDate desc"}
    )

async def get_bill(congress, bill_type, number):
    return await api_get(
        f"bill/{congress}/{bill_type}/{number}"
    )

async def get_bill_collection(congress, bill_type, number, collection):
    return await api_get(
        f"bill/{congress}/{bill_type}/{number}/{collection}",
        {"limit": 250}
    )

async def get_members(congress, offset=0):
    return await api_get(
        f"member/congress/{congress}",
        {"limit": 250, "offset": offset}
    )

async def get_member(bioguide_id):
    return await api_get(f"member/{bioguide_id}")

async def get_house_votes(congress, session, offset=0):
    return await api_get(
        f"house-vote/{congress}/{session}",
        {"limit": 250, "offset": offset}
    )

async def get_house_vote(congress, session, vote_number):
    return await api_get(
        f"house-vote/{congress}/{session}/{vote_number}"
    )

def official_url(congress, bill_type, number):
    slugs = {"hr": "house-bill", "s": "senate-bill",
             "hjres": "house-joint-resolution", "sjres": "senate-joint-resolution",
             "hconres": "house-concurrent-resolution", "sconres": "senate-concurrent-resolution",
             "hres": "house-resolution", "sres": "senate-resolution"}
    n = int(congress)
    suffix = "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"https://www.congress.gov/bill/{n}{suffix}-congress/{slugs.get(bill_type, bill_type)}/{number}"

def extract_bill(item, congress):
    sponsors = item.get("sponsors") or []
    sponsor = sponsors[0] if sponsors else {}
    latest = item.get("latestAction") or {}

    return {
        "congress": congress,
        "bill_type": str(item.get("type", "")).lower(),
        "bill_number": int(item.get("number", 0)),
        "title": item.get("title", "Untitled legislation"),
        "origin_chamber": item.get("originChamber"),
        "introduced_date": item.get("introducedDate"),
        "latest_action_date": latest.get("actionDate"),
        "latest_action": latest.get("text"),
        "sponsor_name": " ".join(
            str(sponsor.get(k, "") or "")
            for k in ["firstName", "middleName", "lastName"]
        ).strip(),
        "sponsor_party": sponsor.get("party"),
        "sponsor_state": sponsor.get("state"),
        "sponsors": sponsors,
        "status": "unclassified",
        "policy_areas": [],
        "cosponsors": [],
        "official_url": official_url(
            congress,
            str(item.get("type", "")).lower(),
            item.get("number", 0)
        ),
        "raw_data": item,
        "last_synced_at": datetime.now(timezone.utc).isoformat()
    }

def classify_status(actions):
    t = " ".join(str(a.get("text", "")).lower() for a in actions)
    if "became public law" in t or "became private law" in t:
        return "enacted"
    if "vetoed" in t:
        return "vetoed"
    house = any(x in t for x in ("passed house", "passed/agreed to in house", "agreed to in house",
                "on passage passed", "suspend the rules and pass the bill agreed to"))
    senate = any(x in t for x in ("passed senate", "passed/agreed to in senate", "agreed to in senate"))
    if house and senate:
        return "passed_both"
    if house:
        return "passed_house"
    if senate:
        return "passed_senate"
    if "failed of passage" in t or "on passage failed" in t:
        return "failed"
    if "referred to" in t:
        return "in_committee"
    if "introduced" in t:
        return "introduced"
    return "in_progress"
