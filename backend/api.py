from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json
import os
import sys
import numpy as np
import requests
import re
import chromadb
from urllib.parse import quote

# Path Setup
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
DATA_DIR = os.path.join(ROOT_DIR, "data")
CHROMA_DIR = os.path.join(DATA_DIR, "chroma_db")

# The JSON files live in frontend/src/assets/
ASSETS_DIR = os.path.join(ROOT_DIR, "frontend", "src", "assets")
USERS_FILE = os.path.join(ASSETS_DIR, "top_500_users.json")
ITEMS_FILE = os.path.join(ASSETS_DIR, "top_500_items.json")

app = FastAPI(title="BeverageHub API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Persistent Chroma Client
db_client = chromadb.PersistentClient(path=CHROMA_DIR)
beer_col = db_client.get_or_create_collection("beer_collection")
user_col = db_client.get_or_create_collection("user_palate_collection")

# Load items metadata at startup — keyed by beer_id AND beer_name for fast lookup
_items_data = {}          # key: str(beer_id)
_items_by_name = {}       # key: lower(beer_name)
if os.path.exists(ITEMS_FILE):
    with open(ITEMS_FILE, "r", encoding="utf-8") as _f:
        _raw = json.load(_f)
    for _v in _raw.values():
        _items_data[str(_v.get("beer_id", ""))] = _v
        _items_by_name[(_v.get("beer_name") or "").lower()] = _v

def _cosine_similarity(a, b):
    a, b = np.array(a), np.array(b)
    denom = (np.linalg.norm(a) * np.linalg.norm(b))
    return float(np.dot(a, b) / denom) if denom > 0 else 0.0

def _load_users():
    if os.path.exists(USERS_FILE):
        with open(USERS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}

def _safe_float(val):
    if isinstance(val, (int, float)):
        return float(val)
    if isinstance(val, str):
        val = val.strip()
        if '/' in val:
            try:
                num, den = val.split('/', 1)
                # Normalize any fractional rating (e.g. 13/20) to a 5-point scale
                return round((float(num) / float(den)) * 5, 2)
            except Exception:
                return 0.0
        try:
            return float(val)
        except Exception:
            return 0.0
    return 0.0

class RateRequest(BaseModel):
    user_id: str
    beer_id: str
    rating: float

class ChatRequest(BaseModel):
    user_id: str
    query: str

@app.get("/api/user/recommendations")
def get_recommendations(user_id: str, k: int = 10):
    """
    Fetches the pre-computed user palate vector, queries the beer collection
    for nearest neighbours, filters already-rated beers, then enriches each
    result with averages and LLM summary from top_500_items.json.
    """
    try:
        # 1. Fetch the user's pre-computed palate vector
        user_res = user_col.get(ids=[user_id], include=["embeddings"])

        # ChromaDB returns numpy arrays — use len() instead of boolean check
        if user_res["embeddings"] is None or len(user_res["embeddings"]) == 0:
            print(f"[recs] No embedding found for user '{user_id}'")
            return {"drinks": []}

        user_vector = np.array(user_res["embeddings"][0]).tolist()

        # 2. Load user history to exclude already-rated beers
        history_ids = set()
        if os.path.exists(USERS_FILE):
            with open(USERS_FILE, "r", encoding="utf-8") as f:
                all_users = json.load(f)
            history_ids = {
                str(r["beer/beerId"])
                for r in all_users.get(user_id, {}).get("reviews", [])
            }

        # 3. Query ChromaDB — over-fetch to account for filtered history
        n_fetch = min(k + len(history_ids) + 20, beer_col.count())
        results = beer_col.query(
            query_embeddings=[user_vector],
            n_results=n_fetch,
        )

        # 4. Build result list, skipping already-rated items,
        #    enriched with averages + llm_summary from items JSON
        final_drinks = []
        for i in range(len(results["ids"][0])):
            b_id = results["ids"][0][i]
            if b_id in history_ids:
                continue

            meta = results["metadatas"][0][i]
            distance = results["distances"][0][i]
            match_score = round(max(1.0, 5.0 - distance * 2), 1)

            # Enrich from items JSON
            item = _items_data.get(b_id, {})
            averages = item.get("averages", {})
            llm_summary = item.get("llm_summary", "")

            final_drinks.append({
                "id": b_id,
                "name": meta.get("name", item.get("beer_name", "Unknown")),
                "rating": match_score,
                "averages": {
                    "overall":    round(averages.get("overall", 0), 2),
                    "aroma":      round(averages.get("aroma", 0), 2),
                    "taste":      round(averages.get("taste", 0), 2),
                    "appearance": round(averages.get("appearance", 0), 2),
                    "palate":     round(averages.get("palate", 0), 2),
                },
                "llm_summary": llm_summary,
                "is_recommendation": True,
            })

            if len(final_drinks) >= k:
                break

        print(f"[recs] Returning {len(final_drinks)} recommendations for '{user_id}'")
        return {"drinks": final_drinks}

    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"[recs] Error: {e}")
        return {"drinks": []}


@app.post("/api/rate")
def rate_drink(req: RateRequest):
    """
    Saves a user's rating for a beer into top_500_users.json.
    Creates the user entry if it doesn't exist yet.
    """
    try:
        # Load current data
        if os.path.exists(USERS_FILE):
            with open(USERS_FILE, "r", encoding="utf-8") as f:
                all_users = json.load(f)
        else:
            all_users = {}

        user_id = req.user_id
        beer_id = str(req.beer_id)

        # Get beer name from items data or ChromaDB metadata
        beer_name = "Unknown"
        beer_style = ""
        item = _items_data.get(beer_id, {})
        if item:
            beer_name = item.get("beer_name", "Unknown")
            beer_style = item.get("beer_style", "")
        else:
            # Fall back to ChromaDB metadata
            try:
                meta_res = beer_col.get(ids=[beer_id], include=["metadatas"])
                if meta_res["ids"]:
                    beer_name = meta_res["metadatas"][0].get("name", "Unknown")
            except Exception:
                pass

        # Ensure user exists in the data
        if user_id not in all_users:
            all_users[user_id] = {"reviews": []}

        user_data = all_users[user_id]
        if "reviews" not in user_data:
            user_data["reviews"] = []

        # Check if already rated — update it
        existing = next((r for r in user_data["reviews"] if str(r.get("beer/beerId")) == beer_id), None)
        if existing:
            existing["review/overall"] = req.rating
            print(f"[rate] Updated rating for '{user_id}' on beer {beer_id} → {req.rating}")
        else:
            # Append a new review entry
            user_data["reviews"].append({
                "beer/beerId": int(beer_id) if beer_id.isdigit() else beer_id,
                "beer/name": beer_name,
                "beer/style": beer_style,
                "review/overall": req.rating,
                "review/aroma": 0,
                "review/taste": 0,
                "review/appearance": 0,
                "review/palate": 0,
                "review/text": "",
            })
            print(f"[rate] New rating for '{user_id}' on '{beer_name}' → {req.rating}")

        # Persist back to disk
        with open(USERS_FILE, "w", encoding="utf-8") as f:
            json.dump(all_users, f, indent=2)

        return {"success": True, "beer_name": beer_name, "rating": req.rating}

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/user/profile")
def get_user_profile(user_id: str):
    """Returns user stats, LLM summary, and full review list for the Profile page."""
    try:
        all_users = _load_users()
        user = all_users.get(user_id, {})
        reviews = user.get("reviews", [])
        llm_summary = user.get("llm_summary", "")

        styles = list({r.get("beer/style", "") for r in reviews if r.get("beer/style")})
        formatted_reviews = [
            {
                "id": str(r.get("beer/beerId", "")),
                "name": r.get("beer/name", "Unknown"),
                "style": r.get("beer/style", ""),
                "rating": _safe_float(r.get("review/overall", 0)),
                "aroma": _safe_float(r.get("review/aroma", 0)),
                "taste": _safe_float(r.get("review/taste", 0)),
                "appearance": _safe_float(r.get("review/appearance", 0)),
                "palate": _safe_float(r.get("review/palate", 0)),
                "text": r.get("review/text", "")
            }
            for r in reviews
        ]

        return {
            "username": user_id,
            "reviews_count": len(reviews),
            "styles_count": len(styles),
            "llm_user_summary": llm_summary,
            "reviews": formatted_reviews,
        }
    except Exception as e:
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat")
def chat(req: ChatRequest):
    """
    Rule-based chatbot with 3 intents:
      1. profile/taste/friends   → user's LLM taste summary
      2. about/tell me about X   → item's LLM summary
      3. will i like / should i  → cosine similarity + reasoning
    """
    try:
        q = req.query.lower().strip()
        user_id = req.user_id
        all_users = _load_users()
        user = all_users.get(user_id, {})

        # ── INTENT 1: taste profile ──────────────────────────────────────
        profile_keywords = ["taste profile", "my profile", "tasteful", "my taste",
                            "what do i like", "my palate", "about me", "my friends",
                            "who am i", "my preferences"]
        if any(kw in q for kw in profile_keywords):
            summary = user.get("llm_summary", "")
            if summary:
                reviews = user.get("reviews", [])
                top = sorted(reviews, key=lambda r: _safe_float(r.get("review/overall", 0)), reverse=True)[:3]
                top_str = ", ".join(r.get("beer/name", "?") for r in top) if top else "none yet"
                msg = (
                    f"**Your Palate Blueprint**\n\n"
                    f"{summary}\n\n"
                    f"**Your top-rated drinks so far:** {top_str}"
                )
                return {"message": msg}
            return {"message": f"I don't have a taste profile for you yet, {user_id}. Rate a few more drinks!"}

        # ── INTENT 2: item info ──────────────────────────────────────────
        about_patterns = ["tell me about", "what is", "info about", "about the beer",
                          "describe", "explain", "details on", "what about"]
        matched_about = next((p for p in about_patterns if p in q), None)
        if matched_about:
            # Extract beer name after the trigger phrase
            beer_query = q.split(matched_about, 1)[-1].strip().strip('"').strip("'")
            # Find best match in items
            item = _items_by_name.get(beer_query)
            if not item:
                # Fuzzy: find first item whose name contains the query
                item = next((v for k, v in _items_by_name.items() if beer_query in k), None)
            if item:
                avgs = item.get("averages", {})
                msg = (
                    f"**{item['beer_name']}**\n"
                    f"Style: {item.get('beer_style', 'Unknown')}\n\n"
                    f"**Avg Ratings** — "
                    f"Overall: {avgs.get('overall', 0):.1f} | "
                    f"Aroma: {avgs.get('aroma', 0):.1f} | "
                    f"Taste: {avgs.get('taste', 0):.1f} | "
                    f"Appearance: {avgs.get('appearance', 0):.1f} | "
                    f"Palate: {avgs.get('palate', 0):.1f}\n\n"
                    f"**Sommelier Notes:**\n{item.get('llm_summary', 'No summary available.')}"
                )
                return {"message": msg}
            return {"message": f"I couldn't find a beer matching \"{beer_query}\" in my collection. Try a different name."}

        # ── INTENT 3: will I like it? ────────────────────────────────────
        like_patterns = ["will i like", "should i try", "would i enjoy", "do i like",
                         "is it for me", "recommend me", "will i enjoy"]
        matched_like = next((p for p in like_patterns if p in q), None)
        if matched_like:
            beer_query = q.split(matched_like, 1)[-1].strip().strip('"').strip("'")
            item = _items_by_name.get(beer_query) or next(
                (v for k, v in _items_by_name.items() if beer_query in k), None
            )
            if not item:
                return {"message": f"I couldn't find \"{beer_query}\". Try asking \"will I like [exact beer name]?\""}

            b_id = str(item["beer_id"])
            # Get user vector
            u_res = user_col.get(ids=[user_id], include=["embeddings"])
            
            # SAFE NUMPY CHECK: u_res["embeddings"] might be a numpy array, comparing it to None or len() directly can crash
            embeddings_list = u_res.get("embeddings", [])
            if embeddings_list is None or len(embeddings_list) == 0:
                return {"message": "I need more ratings from you before I can make personalised predictions!"}
            
            user_vec = np.array(embeddings_list[0]).tolist()

            # Get beer vector
            b_res = beer_col.get(ids=[b_id], include=["embeddings"])
            b_embeddings = b_res.get("embeddings", [])
            if b_embeddings is None or len(b_embeddings) == 0:
                return {"message": f"I don't have an embedding for {item['beer_name']} yet."}
            
            beer_vec = np.array(b_embeddings[0]).tolist()

            sim = _cosine_similarity(user_vec, beer_vec)  # 0-1
            pct = round(sim * 100, 1)

            # Build reasoning from user history
            reviews = user.get("reviews", [])
            top = sorted(reviews, key=lambda r: _safe_float(r.get("review/overall", 0)), reverse=True)[:3]
            top_names = ", ".join(r.get("beer/name", "?") for r in top) if top else "nothing yet"
            user_summary = user.get("llm_summary", "your established palate")

            avgs = item.get("averages", {})
            verdict = "✅ **Yes, you'll likely enjoy it!**" if sim > 0.5 else "⚠️ **This might not be your style.**"

            msg = (
                f"{verdict}\n\n"
                f"**Match Score: {pct}%** similarity to your taste profile.\n\n"
                f"**Why:** Based on your profile — {user_summary[:200]}...\n\n"
                f"You previously loved: **{top_names}**.\n\n"
                f"**{item['beer_name']}** is a *{item.get('beer_style', 'beer')}* "
                f"with an avg overall rating of **{avgs.get('overall', 0):.1f}/5**.\n\n"
                f"**Sommelier's verdict:** {item.get('llm_summary', '')[:300]}..."
            )
            return {"message": msg}

        # ── FALLBACK ─────────────────────────────────────────────────────
        return {
            "message": (
                "I can help you with:\n"
                "› **\"What's my taste profile?\"** — see your palate summary\n"
                "› **\"Tell me about [beer name]\"** — get tasting notes\n"
                "› **\"Will I like [beer name]?\"** — personalised recommendation"
            )
        }

    except Exception as e:
        import traceback; traceback.print_exc()
        return {"message": "Something went wrong. Please try again."}


@app.get("/api/search")
def search_drinks(q: str):
    """Client-side search backed by the items JSON."""
    try:
        if not os.path.exists(ITEMS_FILE):
            return {"drinks": []}
        with open(ITEMS_FILE, "r", encoding="utf-8") as f:
            items = json.load(f)
        query = q.lower()
        results = [
            {"id": v["beer_id"], "name": v["beer_name"],
             "rating": v.get("averages", {}).get("overall", 0)}
            for v in items.values()
            if query in (v.get("beer_name") or "").lower()
        ][:20]
        return {"drinks": results}
    except Exception as e:
        print(f"[search] Error: {e}")
        return {"drinks": []}


@app.get("/api/image")
def get_drink_image(q: str):
    """Keep existing Bing scraper for frontend visuals."""
    try:
        url = f"https://www.bing.com/images/search?q={quote(q + ' beer bottle')}"
        headers = {"User-Agent": "Mozilla/5.0"}
        res = requests.get(url, headers=headers, timeout=3)
        match = re.search(r'murl":"(.*?)"', res.text)
        if match:
            return RedirectResponse(url=match.group(1))
    except:
        pass
    return RedirectResponse(url="https://lh3.googleusercontent.com/aida-public/AB6AXuCmz0DJi-ISgJSEJT3E-_99WpeQUFxagY4Uu64o9f3npzYQuIwz3kNXwh0GVwIgSCQ9j4ta0tCWf0ue-lyv26-9vf5G3DNOWfhJxIEhS8BrkrlKfKM6XVToTNEcGn21aAVY7_dSKga4XixmK1DZYfFUKcfUKeCvzmnwAivdhAcRTRX-Wh5Cdt0RK2wtikqWJ8BvqVXeFJgohMRUPVSJIUMoW8QiTbKP3xiqj_wKbILdOBoshV3t0KZl9svrpeeVpn7Gvwrh7xT_D_0")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)