from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random
import os
import sys
import requests
import re
from urllib.parse import quote

# Append parent dir so we can import from existing python scripts if needed
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.agents import agent_0_router, agent_1_user_profiler, agent_2_item_profiler, agent_3_deterministic, save_user_profile, get_user_history_details, save_user_rating
from src.vector_search import find_top_matches, get_beer_embedding, get_chroma_collection

app = FastAPI(title="BeverageHub", description="Beer Recommendation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For Vite Dev Server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    user_id: str
    query: str

class ProfileRequest(BaseModel):
    user_id: str
    tags: list[str]
    bitterness: int
    sweetness: int
    alcohol_content: int
    carbonation: int

class RateRequest(BaseModel):
    user_id: str
    beer_id: str
    rating: float

@app.get("/api/health")
def health_check():
    return {"status": "Server Online"}

@app.post("/api/profile")
def generate_profile(req: ProfileRequest):
    """
    Saves the custom personalized data to our user cache database.
    """
    save_user_profile(req.user_id, req.tags, req.bitterness, req.sweetness, req.alcohol_content, req.carbonation)
    return {
        "status": "success",
        "message": f"Profile for {req.user_id} compiled and saved in cache.",
        "taste_vector": [random.random() for _ in range(384)] # Mock embedding
    }

@app.post("/api/rate")
def rate_drink(req: RateRequest):
    save_user_rating(req.user_id, req.beer_id, req.rating)
    return {"status": "success", "message": "Rating saved and user profile updated."}

@app.get("/api/users")
def get_all_users():
    """Returns a list of all registered profile names for testing purposes."""
    import json
    import os
    cache_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "users_cache.json")
    if not os.path.exists(cache_file):
        return {"users": []}
    with open(cache_file, "r") as f:
        data = json.load(f)
    return {"users": list(data.keys())}

@app.get("/api/user/history")
def get_user_history(user_id: str):
    history = get_user_history_details(user_id, limit=10)
    
    for item in history:
        r = float(item.get("rating", 0.0))
        # Normalize ratings from 20-point scales (like RateBeer) down to 5
        if r > 5.0:
            item["rating"] = round(r / 4.0, 1)
        else:
            item["rating"] = round(r, 1)

    return {"drinks": history}

@app.get("/api/user/profile")
def get_full_user_profile(user_id: str):
    import json
    import os
    cache_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "users_cache.json")
    if not os.path.exists(cache_file):
        return {"error": "User not found"}
    with open(cache_file, "r") as f:
        data = json.load(f)
    
    if user_id in data:
        user_data = data[user_id]
        custom_profile = None
        reviews = []
        for item in user_data:
            if item.get("beerId") == "CUSTOM_PROFILE":
                custom_profile = item
            else:
                reviews.append(item)
        return {
            "custom_profile": custom_profile,
            "reviews_count": len(reviews),
            "reviews": reviews
        }
    return {"error": "User not found"}

@app.get("/api/search")
def api_search_beers(q: str, limit: int = 5):
    from src.vector_search import search_beers
    try:
        results = search_beers(q, limit)
        for r in results:
            r["rating"] = 0
        return {"drinks": results}
    except Exception as e:
        print(f"Search error: {e}")
        return {"drinks": []}

@app.get("/api/global/top")
def get_global_top():
    col = get_chroma_collection()
    res = col.get(limit=10)
    drinks = []
    if res and res['ids']:
        for i in range(len(res['ids'])):
            drinks.append({
                "id": res['ids'][i],
                "name": res['metadatas'][i].get("name", "Unknown"),
                "rating": 5.0 # Hardcoded top rating for mockup
            })
    return {"drinks": drinks}

@app.get("/api/user/recommendations")
def get_user_recommendations(user_id: str, k: int = 10):
    """
    Builds an average taste embedding from user's top-rated beers,
    then queries ChromaDB for the top-K most similar unrated beers.
    """
    import numpy as np
    from src.agents import get_user_top_beers
    from src.vector_search import get_beer_embedding, get_chroma_collection

    try:
        # Get the user's rated beer IDs
        rated_ids = get_user_top_beers(user_id, limit=20)
        rated_ids = [bid for bid in rated_ids if bid != "CUSTOM_PROFILE"]

        if not rated_ids:
            return {"drinks": []}

        # Build average embedding from rated beers
        embs = []
        for bid in rated_ids:
            emb = get_beer_embedding(bid)
            # emb is a list or numpy array — check it's non-empty and not all zeros
            if emb is not None and len(emb) > 0 and any(v != 0 for v in emb):
                embs.append(list(emb))

        if not embs:
            return {"drinks": []}

        avg_emb = np.mean(embs, axis=0).tolist()

        # Query ChromaDB for similar beers
        col = get_chroma_collection()
        if col is None:
            return {"drinks": []}

        # Fetch more than k to allow filtering out already-rated ones
        results = col.query(query_embeddings=[avg_emb], n_results=k + len(rated_ids))

        drinks = []
        rated_set = set(str(bid) for bid in rated_ids)

        if results and results['ids'] and results['ids'][0]:
            for i, beer_id in enumerate(results['ids'][0]):
                if str(beer_id) in rated_set:
                    continue  # Skip already rated
                meta = results['metadatas'][0][i]
                sim_score = round(1.0 - (results['distances'][0][i] / 2), 2)
                drinks.append({
                    "id": beer_id,
                    "name": meta.get("name", "Unknown"),
                    "rating": round(min(5.0, sim_score * 5), 1)
                })
                if len(drinks) >= k:
                    break

        return {"drinks": drinks}

    except Exception as e:
        print(f"[ERROR] /api/user/recommendations: {e}")
        import traceback; traceback.print_exc()
        return {"drinks": []}


@app.post("/api/chat")
async def chat_interaction(req: ChatRequest):
    """
    Agent 0 routes the query -> Agent 2 searches ChromaDB -> Agent 3 evaluates.
    """
    full_query = f"User {req.user_id} asks: {req.query}"
    
    intent = agent_0_router(req.query)
    
    if intent == "PROFILE":
        u_id, rated_ids, rated_names, u_styles, u_profile = agent_1_user_profiler(full_query, known_user_id=req.user_id)
        return {
            "action": "chat",
            "message": u_profile,
            "drink": None
        }
        
    if intent == "ITEM":
        m_id, m_name, m_style, i_profile = agent_2_item_profiler(full_query)
        if not m_id:
            return {
                "action": "chat",
                "message": f"I couldn't find a matching beverage in the local database.",
                "drink": None
            }
        return {
            "action": "chat",
            "message": i_profile,
            "drink": None
        }
    
    # Otherwise: RECOMMENDATION
    u_id, rated_ids, rated_names, u_styles, u_profile = agent_1_user_profiler(full_query, known_user_id=req.user_id)
    m_id, m_name, m_style, i_profile = agent_2_item_profiler(full_query)
    
    if not m_id:
        return {
            "action": "chat",
            "message": f"I couldn't find a matching beer in the local database for your request. Please try searching for a different craft beer.",
            "drink": None
        }
        
    target_emb = get_beer_embedding(m_id)
    matches = find_top_matches(target_emb, rated_ids) if target_emb is not None else []
    
    decision, score, explanation = agent_3_deterministic(
        u_profile, i_profile, matches, u_styles, m_style
    )
    
    if decision == "YES":
        rating = round(min(5.0, max(1.0, score * 10)), 1)
        return {
            "action": "spawn_drink",
            "message": explanation,
            "drink": {
                "id": str(m_id),
                "name": m_name,
                "rating": rating,
                "desc": i_profile
            }
        }
    else:
        return {
            "action": "chat",
            "message": explanation,
            "drink": None
        }

_IMAGE_CACHE = {}

@app.get("/api/image")
def get_drink_image(q: str):
    q_lower = q.lower()
    if q_lower in _IMAGE_CACHE:
        return RedirectResponse(url=_IMAGE_CACHE[q_lower])

    try:
        url = f"https://www.bing.com/images/search?q={quote(q + ' beer bottle glass')}"
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
        res = requests.get(url, headers=headers, timeout=5)
        html = res.text
        
        found_url = None
        match = re.search(r'murl&quot;:&quot;(.*?)&quot;', html)
        if match: 
            found_url = match.group(1)
        else:
            match2 = re.search(r'"murl":"(.*?)"', html)
            if match2: 
                found_url = match2.group(1)
            else:
                match3 = re.search(r'src="(https://tse\d\.mm\.bing\.net/th\?id=.*?)"', html)
                if match3: found_url = match3.group(1)

        if found_url:
            _IMAGE_CACHE[q_lower] = found_url
            return RedirectResponse(url=found_url)
            
    except Exception as e:
        print("Bing scrape error:", e)

    fallback = "https://lh3.googleusercontent.com/aida-public/AB6AXuCmz0DJi-ISgJSEJT3E-_99WpeQUFxagY4Uu64o9f3npzYQuIwz3kNXwh0GVwIgSCQ9j4ta0tCWf0ue-lyv26-9vf5G3DNOWfhJxIEhS8BrkrlKfKM6XVToTNEcGn21aAVY7_dSKga4XixmK1DZYfFUKcfUKeCvzmnwAivdhAcRTRX-Wh5Cdt0RK2wtikqWJ8BvqVXeFJgohMRUPVSJIUMoW8QiTbKP3xiqj_wKbILdOBoshV3t0KZl9svrpeeVpn7Gvwrh7xT_D_0"
    return RedirectResponse(url=fallback)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
