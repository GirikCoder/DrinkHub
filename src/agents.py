import os
import json
import re
import numpy as np
from dotenv import load_dotenv
from groq import Groq
from sentence_transformers import SentenceTransformer

# Import our new ChromaDB-powered vector search functions
try:
    from src.vector_search import search_beer_by_name, get_beer_by_id, find_top_matches, get_beer_embedding, get_embedder
except ImportError:
    from vector_search import search_beer_by_name, get_beer_by_id, find_top_matches, get_beer_embedding, get_embedder

# Load Environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def personalize_text(text):
    """Replace third-person LLM references with second-person for a direct, personal tone."""
    replacements = [
        (r'\bThis user\b', 'You'),
        (r'\bthis user\b', 'you'),
        (r'\bThe user\b', 'You'),
        (r'\bthe user\b', 'you'),
        (r"\bthe user's\b", 'your'),
        (r"\bThe user's\b", 'Your'),
        (r'\bfor the user\b', 'for you'),
        (r'\bRECOMMENDED for you\b', 'RECOMMENDED for you'),
    ]
    for pattern, replacement in replacements:
        text = re.sub(pattern, replacement, text)
    return text

_USERS_CACHE = None

def get_user_top_beers(profile_name, limit=10):
    global _USERS_CACHE
    if _USERS_CACHE is None:
        base_dir = os.path.dirname(__file__)
        filepath = os.path.join(base_dir, "..", "data", "users_cache.json")
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                _USERS_CACHE = json.load(f)
        except Exception as e:
            print(f"[ERROR] Could not read user data: {e}")
            _USERS_CACHE = {}
            
    if _USERS_CACHE and profile_name in _USERS_CACHE:
        user_ratings = _USERS_CACHE[profile_name]
        # Sort by rating descending
        sorted_ratings = sorted(user_ratings, key=lambda x: x.get('rating', 0), reverse=True)
        top = sorted_ratings[:limit]
        return [x['beerId'] for x in top]
    return []

def save_user_profile(profile_name, tags, bitterness, sweetness, alcohol_content, carbonation):
    global _USERS_CACHE
    if _USERS_CACHE is None:
        get_user_top_beers("") # force load cache
        
    if profile_name not in _USERS_CACHE:
        _USERS_CACHE[profile_name] = []
        
    _USERS_CACHE[profile_name].append({
        "beerId": "CUSTOM_PROFILE",
        "rating": 5,
        "tags": tags,
        "bitterness": bitterness,
        "sweetness": sweetness,
        "alcohol_content": alcohol_content,
        "carbonation": carbonation
    })
    
    base_dir = os.path.dirname(__file__)
    filepath = os.path.join(base_dir, "..", "data", "users_cache.json")
    try:
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(_USERS_CACHE, f)
    except Exception as e:
        print(f"[ERROR] Could not write user data: {e}")

def save_user_rating(profile_name, beer_id, rating):
    global _USERS_CACHE
    if _USERS_CACHE is None:
        get_user_top_beers("")
        
    if profile_name not in _USERS_CACHE:
        _USERS_CACHE[profile_name] = []
        
    # Check if they already rated it to update, otherwise append
    found = False
    for item in _USERS_CACHE[profile_name]:
        if item.get("beerId") == beer_id:
            item["rating"] = float(rating)
            found = True
            break
            
    if not found:
        _USERS_CACHE[profile_name].append({
            "beerId": str(beer_id),
            "rating": float(rating)
        })
        
    base_dir = os.path.dirname(__file__)
    filepath = os.path.join(base_dir, "..", "data", "users_cache.json")
    try:
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(_USERS_CACHE, f)
    except Exception as e:
        print(f"[ERROR] Could not write user data: {e}")

def get_user_history_details(profile_name, limit=10):
    global _USERS_CACHE
    if _USERS_CACHE is None: get_user_top_beers("")
    
    top_beer_ids = get_user_top_beers(profile_name, limit + 2)
    results = []
    
    def find_rating(bid):
        for item in _USERS_CACHE.get(profile_name, []):
            if item.get("beerId") == bid: return item.get("rating", 0)
        return 0
        
    for bid in top_beer_ids:
        if len(results) >= limit: break
        if bid == "CUSTOM_PROFILE": continue
        
        b_data = get_beer_by_id(bid)
        if b_data:
            results.append({
                "id": bid,
                "name": b_data.get('name', 'Unknown'),
                "rating": find_rating(bid)
            })
    return results

# --- The 3 Agents ---

def agent_0_router(query):
    """Classifies the query intent to route to the correct agent."""
    prompt = f"Classify the following query into exactly one of these three categories:\n" \
             f"PROFILE - The user is asking about their own taste, palate, or history (e.g. 'What are my tastes').\n" \
             f"ITEM - The user is asking for information about a specific beverage (e.g. 'Tell me about Guinness').\n" \
             f"RECOMMENDATION - The user is asking if they will like a beverage, or asks for a recommendation.\n\n" \
             f"Query: \"{query}\"\nReturn ONLY the category name."
    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.0
        )
        category = response.choices[0].message.content.strip().upper()
        if "PROFILE" in category: return "PROFILE"
        if "ITEM" in category: return "ITEM"
        return "RECOMMENDATION"
    except:
        return "RECOMMENDATION"


def agent_1_user_profiler(query, known_user_id=None):
    """Extracts Profile Name and builds a palate profile based on their beer history."""
    if known_user_id and known_user_id.strip():
        profile_name = known_user_id.strip()
    else:
        extract_prompt = f"Extract the username or profile name from this query: '{query}'. Return ONLY a valid JSON object with the key 'profile_name'. Example: {{\"profile_name\": \"hopdog\"}}"
        
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": extract_prompt}],
            response_format={"type": "json_object"}
        )
        profile_name = json.loads(response.choices[0].message.content).get("profile_name", "").strip()
    
    custom_profile_data = None
    if _USERS_CACHE and profile_name in _USERS_CACHE:
        for item in _USERS_CACHE[profile_name]:
            if item.get("beerId") == "CUSTOM_PROFILE":
                custom_profile_data = item
                
    top_beer_ids = get_user_top_beers(profile_name)
    top_beer_ids = [bid for bid in top_beer_ids if bid != "CUSTOM_PROFILE"]
    
    top_beer_names = []
    top_beer_styles = set()
    for bid in top_beer_ids:
        b_data = get_beer_by_id(bid)
        if b_data:
            top_beer_names.append(b_data['name'])
            # Accumulate styles for mathematical overlap later
            if b_data.get('style') and b_data['style'] != 'Unknown':
                top_beer_styles.add(b_data['style'])
    
    if custom_profile_data is not None:
        tags = custom_profile_data.get("tags", [])
        bitterness = custom_profile_data.get("bitterness", 3)
        profile_prompt = (
            f"You are a Master Cicerone. A user completed a taste profile with tags: {tags} and bitterness {bitterness}/5. "
            f"Analyze their palate. You MUST return ONLY a valid JSON object with EXACTLY three keys: 'palate', 'styles', 'persona'. "
            f"Each value must be a single short sentence."
        )
    else:
        profile_prompt = (
            f"A user's highest rated beers are: {top_beer_names}. "
            f"You are a Master Cicerone. Analyze their palate based on these beers. "
            f"You MUST return ONLY a valid JSON object with EXACTLY three keys: 'palate', 'styles', 'persona'. "
            f"Each value must be a single short sentence."
        )
    
    try:
        if not top_beer_names and custom_profile_data is None:
            raise ValueError("No history")
        profile_response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": profile_prompt}],
            response_format={"type": "json_object"}
        )
        data = json.loads(profile_response.choices[0].message.content)
        profile_txt = personalize_text(
            f"- **Palate Analysis:** {data.get('palate', 'Complex flavor appreciation.')}\n\n"
            f"- **Favored Styles:** {data.get('styles', 'Various craft styles.')}\n\n"
            f"- **Pairing Persona:** {data.get('persona', 'Adventurous drinker.')}"
        )
    except:
        profile_txt = "- **Palate Analysis:** New user.\n\n- **Favored Styles:** Unknown\n\n- **Pairing Persona:** Blank canvas."
        
    return profile_name, top_beer_ids, top_beer_names, top_beer_styles, profile_txt

def agent_2_item_profiler(query):
    """Extracts target beer name, searches ChromaDB, and builds a Cicerone item profile."""
    extract_prompt = (
        f"Extract the target beer name that the user wants a recommendation for from this query: '{query}'. "
        f"Return ONLY a valid JSON object with the key 'beer_name'. "
        f"Example: {{\"beer_name\": \"Guinness Stout\"}}"
    )
    
    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": extract_prompt}],
        response_format={"type": "json_object"}
    )
    
    beer_name = json.loads(response.choices[0].message.content).get("beer_name", "")
    
    # Search ChromaDB
    b_data = search_beer_by_name(beer_name)
    
    if b_data:
        title = b_data['name']
        style = b_data['style']
        plot = b_data['plot'] # which is our aggregated reviews
        b_id = b_data['id']
    else:
        print(f"\n[INFO] '{beer_name}' not found in local database.")
        title = beer_name
        style = "Unknown"
        plot = "No data available."
        b_id = None
        
    profile_prompt = (
        f"You are a Master Cicerone. Write a very brief sensory profile of this beer.\n"
        f"You MUST return ONLY a valid JSON object with EXACTLY three keys: 'flavor', 'traits', 'palate'.\n"
        f"Each value must be a single short sentence.\n\n"
        f"Beer: {title}\n"
        f"Style: {style}\n"
        f"Community Reviews: {plot}"
    )
    
    try:
        profile_response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": profile_prompt}],
            response_format={"type": "json_object"}
        )
        data = json.loads(profile_response.choices[0].message.content)
        item_profile = personalize_text(
            f"- **Flavor Profile:** {data.get('flavor', 'No data.')}\n\n"
            f"- **Stylistic Traits:** {data.get('traits', 'No data.')}\n\n"
            f"- **Ideal Palate:** {data.get('palate', 'Everyone.')}"
        )
    except:
        item_profile = "- **Flavor Profile:** Unknown.\n\n- **Stylistic Traits:** Unknown\n\n- **Ideal Palate:** Unknown."
    
    return b_id, title, style, item_profile

# --- Deterministic Math ---

def cosine_sim(vec1, vec2):
    v1, v2 = np.array(vec1), np.array(vec2)
    dot = np.dot(v1, v2)
    norm = np.linalg.norm(v1) * np.linalg.norm(v2)
    return float(dot / norm) if norm != 0 else 0.0

def agent_3_deterministic(user_profile_txt, item_profile_txt, vector_matches,
                          user_top_styles, target_beer_style):
                          
    embedder = get_embedder()

    # SIGNAL 1: Semantic Profile Similarity (LLM to LLM match)
    user_vec = embedder.encode(user_profile_txt).tolist()
    item_vec = embedder.encode(item_profile_txt).tolist()
    semantic_sim = cosine_sim(user_vec, item_vec)

    # SIGNAL 2: Vector Match Score from ChromaDB
    if vector_matches:
        match_scores = [m['similarity_score'] for m in vector_matches]
        avg_vector_sim = sum(match_scores) / len(match_scores)
    else:
        avg_vector_sim = 0.0

    # SIGNAL 3: Style Jaccard Overlap
    target_st_set = {target_beer_style} if target_beer_style and target_beer_style != 'Unknown' else set()
    user_st_set = user_top_styles

    if target_st_set or user_st_set:
        genre_overlap = len(target_st_set & user_st_set) / len(target_st_set | user_st_set)
    else:
        genre_overlap = 0.0

    # Weights
    W_SEMANTIC = 0.35   
    W_VECTOR   = 0.40   
    W_GENRE    = 0.25   

    composite_score = (W_SEMANTIC * semantic_sim) + (W_VECTOR * avg_vector_sim) + (W_GENRE * genre_overlap)

    THRESHOLD = 0.50
    decision = "YES" if composite_score >= THRESHOLD else "NO"

    decision_text = "RECOMMENDED" if decision == "YES" else "NOT RECOMMENDED"
    human_prompt = (
        f"You are a Master Cicerone. Based on our recommendation engine, this beer is {decision_text} for the user.\n"
        f"Match Metrics: Overall={composite_score*100:.1f}%, Profile={semantic_sim*100:.1f}%, History={avg_vector_sim*100:.1f}%, StyleOverlap={genre_overlap*100:.1f}%.\n"
        f"Target Style: {target_beer_style}. User's Styles: {', '.join(sorted(user_st_set)) if user_st_set else 'None'}\n\n"
        f"You MUST return ONLY a valid JSON object with EXACTLY three keys: 'verdict', 'reasoning', 'key_traits'.\n"
        f"verdict: 1 short sentence summarizing recommendation.\n"
        f"reasoning: 1 sentence explaining why based on the math metrics (translated to english words like 'strong overlap').\n"
        f"key_traits: 1 sentence highlighting what fits their style.\n"
    )
    
    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": human_prompt}],
            temperature=0.5,
            response_format={"type": "json_object"}
        )
        data = json.loads(response.choices[0].message.content)
        human_explanation = personalize_text(
            f"- **Verdict:** {data.get('verdict', decision_text)}\n\n"
            f"- **Why You'll Like It:** {data.get('reasoning', 'It matches your tastes.')}\n\n"
            f"- **Key Matching Traits:** {data.get('key_traits', 'Style overlap.')}"
        )
    except Exception as e:
        human_explanation = f"- **Verdict:** {decision_text}\n\n- **Overall Match:** {composite_score*100:.1f}%\n\n- **Recommendation System:** Fallback."

    return decision, composite_score, human_explanation

# --- Execution ---
if __name__ == "__main__":
    test_query = input("Enter your query (e.g., 'I am hopdog, would I like John Harvards Simcoe IPA?'): ")
    print(f"\nQUERY: {test_query}\n")
    
    print("Agent 1 is analyzing User History...")
    u_id, rated_ids, rated_names, u_styles, u_profile = agent_1_user_profiler(test_query)
    print(f"-> Found Profile Name: {u_id}")
    print(f"-> Top Rated Beers: {rated_names}")
    print(f"-> Profile: {u_profile}\n")
    
    print("Agent 2 is analyzing Target Beer via ChromaDB...")
    m_id, m_name, m_style, i_profile = agent_2_item_profiler(test_query)
    print(f"-> Target Beer ID: {m_id if m_id else 'NOT FOUND'}")
    print(f"-> Item Profile: {i_profile}\n") 
    
    print("System is querying ChromaDB for vector similarities...")
    # Get true embedding for the target beer to compare globally in ChromaDB
    target_emb = get_beer_embedding(m_id) if m_id else None
    matches = find_top_matches(target_emb, rated_ids) if target_emb is not None else []
    print(f"-> Found {len(matches)} mathematically similar beers in the database.\n")
    
    print("=========================================")
    print("Agent 3 (Deterministic) Sensory Verdict:")
    print("=========================================")
    decision, score, explanation = agent_3_deterministic(
        u_profile, i_profile, matches, u_styles, m_style
    )
    print(explanation)
    print("=========================================")