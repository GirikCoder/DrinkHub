import json, os, numpy as np, chromadb

CHROMA_DIR = "data/chroma_db"
USERS_FILE = "frontend/src/assets/top_500_users.json"

db = chromadb.PersistentClient(path=CHROMA_DIR)
user_col = db.get_collection("user_palate_collection")
beer_col = db.get_collection("beer_collection")

user_id = "hopdog"
k = 10

user_res = user_col.get(ids=[user_id], include=["embeddings"])
print("Got user embedding, length:", len(user_res["embeddings"][0]))

user_vector = np.array(user_res["embeddings"][0]).tolist()

with open(USERS_FILE, "r") as f:
    all_users = json.load(f)
history_ids = {str(r["beer/beerId"]) for r in all_users.get(user_id, {}).get("reviews", [])}
print("History IDs count:", len(history_ids))

n_fetch = min(k + len(history_ids) + 20, beer_col.count())
results = beer_col.query(query_embeddings=[user_vector], n_results=n_fetch)
print("Raw results count:", len(results["ids"][0]))

final = []
for i in range(len(results["ids"][0])):
    b_id = results["ids"][0][i]
    if b_id in history_ids:
        continue
    meta = results["metadatas"][0][i]
    dist = results["distances"][0][i]
    score = round(max(1.0, 5.0 - dist * 2), 1)
    final.append({"id": b_id, "name": meta.get("name", "?"), "score": score})
    if len(final) >= k:
        break

print("Final recommendations:", len(final))
for d in final:
    print("  ", d["name"], "(score:", d["score"], ")")
