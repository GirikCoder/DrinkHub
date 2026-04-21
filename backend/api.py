from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random
import os
import sys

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
    save_user_profile(req.user_id, req.tags, req.bitterness)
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
    history = get_user_history_details(user_id, limit=5)
    return {"drinks": history}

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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
