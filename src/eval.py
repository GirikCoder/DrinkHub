"""
eval.py
-------
Full-pipeline offline evaluation of the CF recommendation system for the DrinkHub beer dataset.

Flow per (user, test_item) pair:
  Agent 1  →  LLM builds user taste profile from their 80% history split
  Agent 2  →  LLM builds item profile from beer metadata (ChromaDB)
  Agent 3  →  Deterministic composite score (vector + genre + semantic)
  Metrics  →  Rank test items (the 20% holdout split) by score → NDCG@K and Hit@K

Optimisation:
  - Agent 1 profile is cached per user     (1 LLM call per user)
  - Agent 2 profile is cached per beer     (1 LLM call per unique test beer)
  - Agent 3 is fully deterministic, no LLM

Protocol : Random 80/20 train/test split per user from `users_cache.json`.
Sample   : Random 100 users with at least MIN_RATINGS.
Labels   : Binarized — rating >= RATING_THRESHOLD → relevant (1), else 0

Run from inside the /src directory:
    python eval.py
"""

import os
import sys
import math
import json
import time
import random

import numpy as np
from dotenv import load_dotenv
from groq import Groq
from sentence_transformers import SentenceTransformer

# ── Resolve local imports when running directly from /src ────────────────────
sys.path.insert(0, os.path.dirname(__file__))
from vector_search import get_beer_by_id, find_top_matches

# ── Load env & init clients ──────────────────────────────────────────────────
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
embedder    = SentenceTransformer('all-MiniLM-L6-v2')

# ════════════════════════════════════════════════════════════════════════════
# CONFIG
# ════════════════════════════════════════════════════════════════════════════
RATING_THRESHOLD  = 4.0    # rating >= this → relevant (binarized = 1)
K_VALUES          = [5, 10, 20] # evaluate at top-K
MIN_RATINGS       = 5      # Need at least some history and some test items
EVAL_USERS        = 200    # How many users to sample for this run
HISTORY_SPLIT_PCT = 0.8    # 80% history, 20% test per user
HISTORY_LIMIT     = 10     # max beers fed to Agent 1 for user profile
GROQ_SLEEP_SEC    = 0.2    # small delay between Groq calls to respect rate limits

# Agent 3 weights  (must match agents.py agent_3_deterministic)
W_SEMANTIC = 0.35
W_VECTOR   = 0.40
W_GENRE    = 0.25
THRESHOLD  = 0.50

# ════════════════════════════════════════════════════════════════════════════
# METRIC HELPERS
# ════════════════════════════════════════════════════════════════════════════

def dcg_at_k(binary_labels: list, k: int) -> float:
    """DCG for a ranked list of binary relevance labels. Index 0 = top rank."""
    return sum(rel / math.log2(rank + 1)
               for rank, rel in enumerate(binary_labels[:k], start=1))

def ndcg_at_k(binary_labels: list, k: int) -> float:
    """Normalised DCG. 1.0 = perfect ranking."""
    ideal_dcg = dcg_at_k(sorted(binary_labels, reverse=True), k)
    return (dcg_at_k(binary_labels, k) / ideal_dcg) if ideal_dcg > 0 else 0.0

def hit_at_k(binary_labels: list, k: int) -> int:
    """1 if at least one relevant item is in the top-K, else 0."""
    return 1 if any(binary_labels[:k]) else 0


# ════════════════════════════════════════════════════════════════════════════
# DATA LOADERS & SPLITTING
# ════════════════════════════════════════════════════════════════════════════

def load_beer_dataset():
    """
    Load users_cache.json, filter users, and create history/test splits.
    Returns:
       sampled_users (list of str): user profile names
       user_history (dict): { user_id : [ {beerId, rating}, ... ] }
       user_test    (dict): { user_id : [ {beerId, label}, ... ] }
    """
    base_dir = os.path.dirname(__file__)
    data_path = os.path.join(base_dir, "..", "data", "users_cache.json")
    
    with open(data_path, "r", encoding="utf-8") as f:
        full_cache = json.load(f)
        
    valid_users = [u for u, ratings in full_cache.items() if len(ratings) >= MIN_RATINGS]
    
    # Deterministic sampling for reproducibility within a run
    random.seed(42)
    sampled_users = random.sample(valid_users, min(EVAL_USERS, len(valid_users)))
    
    user_history = {}
    user_test = {}
    
    for user in sampled_users:
        ratings = full_cache[user]
        random.shuffle(ratings) # Shuffle to get a random 80/20 slice
        split_idx = max(1, int(len(ratings) * HISTORY_SPLIT_PCT))
        
        hist_slice = ratings[:split_idx]
        test_slice = ratings[split_idx:]
        
        # Sort history by rating descending so we take the top ones for the profile
        hist_slice.sort(key=lambda x: x.get("rating", 0.0), reverse=True)
        
        user_history[user] = hist_slice
        
        # Binarize the test labels based on threshold
        test_labels = []
        for x in test_slice:
            r = x.get("rating", 0.0)
            lbl = 1 if r >= RATING_THRESHOLD else 0
            test_labels.append({"beerId": x["beerId"], "label": lbl, "raw_rating": r})
            
        user_test[user] = test_labels
        
    return sampled_users, user_history, user_test


# ════════════════════════════════════════════════════════════════════════════
# AGENT 1  —  User Profiler
# ════════════════════════════════════════════════════════════════════════════

_user_profile_cache: dict = {}   # {user_id → (history_ids, profile_text, user_styles)}

def run_agent1(user_id: str, history_items: list) -> tuple:
    if user_id in _user_profile_cache:
        return _user_profile_cache[user_id]

    # Extract top N beer IDs
    top_ids = [item["beerId"] for item in history_items[:HISTORY_LIMIT]]
    
    top_names = []
    user_styles = set()
    
    for bid in top_ids:
        b_data = get_beer_by_id(bid)
        if b_data:
            top_names.append(b_data["name"])
            style = b_data.get("style", "Unknown")
            if style and style != "Unknown":
                user_styles.add(style)
        else:
            top_names.append(f'Beer {bid}')

    profile_prompt = (
        f"A user's highest rated beers are: {top_names}. "
        f"You are a Master Cicerone (Beer Sommelier). Write an engaging 2-sentence profile "
        f"describing their palate, what styles they favor, and what kind of drinker they are. "
        f"Do not list the beer names in your response."
    )
    
    try:
        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": profile_prompt}]
        )
        profile_text = response.choices[0].message.content
    except Exception as e:
        print(f"Agent 1 Error: {e}")
        profile_text = "Standard beer enthusiast."
        
    time.sleep(GROQ_SLEEP_SEC)

    _user_profile_cache[user_id] = (top_ids, profile_text, user_styles)
    return top_ids, profile_text, user_styles


# ════════════════════════════════════════════════════════════════════════════
# AGENT 2  —  Item Profiler
# ════════════════════════════════════════════════════════════════════════════

_item_profile_cache: dict = {}   # {item_id → (profile_text, style)}

def run_agent2(item_id: str) -> tuple:
    if item_id in _item_profile_cache:
        return _item_profile_cache[item_id]

    b_data = get_beer_by_id(item_id)
    if not b_data:
        _item_profile_cache[item_id] = ("", "Unknown")
        return "", "Unknown"

    title = b_data.get('name', 'Unknown')
    style = b_data.get('style', 'Unknown')
    plot  = b_data.get('plot', 'No data available.')

    profile_prompt = (
        f"You are a Master Cicerone. Based on the following information, write a 2-3 sentence "
        f"sensory profile of this beer. Focus on its flavor notes, stylistic traits, and the type of "
        f"palate it appeals to.\n\n"
        f"Beer: {title}\n"
        f"Style: {style}\n"
        f"Community Reviews: {plot}"
    )
    
    try:
        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": profile_prompt}]
        )
        profile_text = response.choices[0].message.content
    except Exception as e:
        print(f"Agent 2 Error: {e}")
        profile_text = ""
        
    time.sleep(GROQ_SLEEP_SEC)

    _item_profile_cache[item_id] = (profile_text, style)
    return profile_text, style


# ════════════════════════════════════════════════════════════════════════════
# AGENT 3  —  Deterministic Scorer
# ════════════════════════════════════════════════════════════════════════════

def cosine_sim(vec1, vec2) -> float:
    v1, v2 = np.array(vec1), np.array(vec2)
    norm   = np.linalg.norm(v1) * np.linalg.norm(v2)
    return float(np.dot(v1, v2) / norm) if norm != 0 else 0.0

def run_agent3(user_profile: str,
               item_profile: str,
               vector_matches: list,
               user_styles: set,
               target_style: str) -> float:
               
    # Signal 1: Semantic profile similarity
    user_vec     = embedder.encode(user_profile).tolist()
    item_vec     = embedder.encode(item_profile).tolist()
    semantic_sim = cosine_sim(user_vec, item_vec)

    # Signal 2: Average vector match score from ChromaDB matches
    avg_vector_sim = (
        sum(m.get('similarity_score', 0) for m in vector_matches) / len(vector_matches)
        if vector_matches else 0.0
    )

    # Signal 3: Style Jaccard overlap
    target_st_set = {target_style} if target_style and target_style != 'Unknown' else set()
    
    if target_st_set or user_styles:
        genre_overlap = len(target_st_set & user_styles) / len(target_st_set | user_styles)
    else:
        genre_overlap = 0.0

    # Composite score
    composite = (
        W_SEMANTIC * semantic_sim
        + W_VECTOR  * avg_vector_sim
        + W_GENRE   * genre_overlap
    )
    return composite


# ════════════════════════════════════════════════════════════════════════════
# FULL PIPELINE EVALUATION LOOP
# ════════════════════════════════════════════════════════════════════════════

def evaluate():
    print("=" * 65)
    print(f"  Full-Pipeline Beer Database Evaluation  |  K={K_VALUES}")
    print(f"  Target Sample: {EVAL_USERS} Users  |  Binarization: rating >= {RATING_THRESHOLD}")
    print("=" * 65)

    print(f"\n[1/4] Loading datasets and splitting history/test (80/20)...")
    sampled_users, user_history, user_test = load_beer_dataset()
    print(f"   Users active in test  : {len(sampled_users)}")
    
    unique_test_items = set()
    for u in sampled_users:
        for t in user_test[u]:
            unique_test_items.add(t["beerId"])
            
    print(f"   Unique test items     : {len(unique_test_items)}")

    # ── Phase A: Pre-build all user profiles (Agent 1) ──────────────────────
    print(f"\n[2/4] Running Agent 1 for {len(sampled_users)} users (LLM profile generation)...")
    for idx, user_id in enumerate(sampled_users, start=1):
        if idx % 5 == 0 or idx == len(sampled_users):
            print(f"   Agent 1 -> {idx}/{len(sampled_users)} users...", end="\r")
        run_agent1(user_id, user_history[user_id])
    print(f"\n   Done. {len(_user_profile_cache)} user profiles cached.")

    # ── Phase B: Pre-build all item profiles (Agent 2) ──────────────────────
    print(f"\n[3/4] Running Agent 2 for {len(unique_test_items)} beers (LLM profile generation)...")
    for idx, item_id in enumerate(unique_test_items, start=1):
        if idx % 10 == 0 or idx == len(unique_test_items):
            print(f"   Agent 2 -> {idx}/{len(unique_test_items)} beers...", end="\r")
        run_agent2(item_id)
    print(f"\n   Done. {len(_item_profile_cache)} item profiles cached.")

    # ── Phase C: Score every test item per user (Agent 3) + compute metrics ─
    print(f"\n[4/4] Running Agent 3 (deterministic scoring) and computing metrics...")
    ndcg_scores = {k: [] for k in K_VALUES}
    hit_scores = {k: [] for k in K_VALUES}
    skipped = 0

    for idx, user_id in enumerate(sampled_users, start=1):
        if idx % 5 == 0 or idx == len(sampled_users):
            print(f"   Agent 3 -> {idx}/{len(sampled_users)} users...", end="\r")

        test_items = user_test[user_id]
        
        # We need at least one positive label in the test set to compute a meaningful Hit/NDCG.
        pos_count = sum(1 for x in test_items if x["label"] == 1)
        if pos_count == 0:
            skipped += 1
            continue

        top_ids, user_profile, user_styles = _user_profile_cache[user_id]

        scored = []
        for t in test_items:
            item_id = t["beerId"]
            true_label = t["label"]

            item_profile, target_style = _item_profile_cache.get(item_id, ("", "Unknown"))
            
            # Use chroma matching to grab closest semantic items if possible
            from vector_search import get_beer_embedding
            target_emb = get_beer_embedding(item_id)
            vector_matches = find_top_matches(target_emb, top_ids) if (target_emb is not None and len(target_emb) > 0) else []

            # Agent 3: full deterministic scoring
            composite = run_agent3(
                user_profile  = user_profile,
                item_profile  = item_profile,
                vector_matches= vector_matches,
                user_styles   = user_styles,
                target_style  = target_style
            )
            scored.append((composite, true_label))

        # Sort by composite score descending → model's ranked list
        scored.sort(key=lambda x: x[0], reverse=True)
        ranked_labels = [label for _, label in scored]

        for k in K_VALUES:
            ndcg_scores[k].append(ndcg_at_k(ranked_labels, k))
            hit_scores[k].append(hit_at_k(ranked_labels, k))

    # ── Final Report ──────────────────────────────────────────────────────────
    print(f"\n\n{'=' * 65}")
    print(f"  EVALUATION RESULTS")
    print(f"{'=' * 65}")
    
    users_eval_count = len(sampled_users) - skipped
    print(f"  Users evaluated  : {users_eval_count}")
    print(f"  Users skipped    : {skipped}  (no positive labels in their test split)")
    print(f"{'=' * 65}")
    
    results_json = {
        "users_evaluated": users_eval_count,
        "users_skipped": skipped,
        "metrics": {}
    }

    if users_eval_count > 0:
        for k in K_VALUES:
            mean_ndcg = float(np.mean(ndcg_scores[k]))
            mean_hit = float(np.mean(hit_scores[k]))
            hits_count = int(np.sum(hit_scores[k]))
            total_users = len(hit_scores[k])
            
            print(f"  K = {k:<2} | NDCG: {mean_ndcg:.4f} | Hit Rate: {mean_hit:.4f} ({hits_count}/{total_users} users had a hit)")
            
            results_json["metrics"][f"K={k}"] = {
                "NDCG": mean_ndcg,
                "Hit_Rate": mean_hit,
                "hits": hits_count,
                "total": total_users
            }
    else:
        print("  Oops! All sampled users were skipped (no positives in test set). Try adjusting split.")
    print(f"{'=' * 65}\n")
    
    # Save to JSON
    output_path = os.path.join(os.path.dirname(__file__), "..", "eval_results.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(results_json, f, indent=4)
    print(f"Results saved to {os.path.abspath(output_path)}")

if __name__ == "__main__":
    evaluate()