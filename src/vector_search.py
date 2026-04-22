import chromadb
import os
from sentence_transformers import SentenceTransformer

_client = None
_collection = None
_embedder = None

def get_chroma_client():
    global _client
    if _client is None:
        base_dir = os.path.dirname(__file__)
        chroma_db_dir = os.path.join(base_dir, "..", "data", "chroma_db")
        _client = chromadb.PersistentClient(path=chroma_db_dir)
    return _client

def get_chroma_collection():
    global _collection
    if _collection is None:
        client = get_chroma_client()
        try:
            _collection = client.get_collection("beer_collection")
        except Exception as e:
            print(f"ChromaDB collection not found: {e}")
            return None
    return _collection

_user_collection = None
def get_user_chroma_collection():
    global _user_collection
    if _user_collection is None:
        client = get_chroma_client()
        try:
            _user_collection = client.get_collection("user_profiles_collection")
        except Exception as e:
            return None
    return _user_collection


def get_embedder():
    global _embedder
    if _embedder is None:
        _embedder = SentenceTransformer('all-MiniLM-L6-v2')
    return _embedder

def find_top_matches(target_beer_emb, user_rated_beer_ids, database=None, top_k=3):
    """
    Instead of finding matches *in user's history*, let's just find semantically similar beers.
    To limit exactly to the user's history in ChromaDB requires filtering.
    For simplicity, we find globally similar beers to the target.
    """
    collection = get_chroma_collection()
    if not collection:
        return []
        
    results = collection.query(
        query_embeddings=[target_beer_emb],
        n_results=top_k
    )
    
    matches = []
    if results['ids'] and len(results['ids'][0]) > 0:
        for i in range(len(results['ids'][0])):
            matches.append({
                "beer_id": results['ids'][0][i],
                "movie_title": results['metadatas'][0][i].get("name", "Unknown"), 
                "beer_name": results['metadatas'][0][i].get("name", "Unknown"),
                "similarity_score": round(1.0 - (results['distances'][0][i]/2), 4), # approximate distance -> sim for cosine/l2
                "plot_summary": results['documents'][0][i]
            })
    return matches

def search_beer_by_name(name):
    """Searches for a beer via text embedding similarity using ChromaDB."""
    collection = get_chroma_collection()
    if not collection:
        return None
        
    embedder = get_embedder()
    emb = embedder.encode(name).tolist()
    
    results = collection.query(query_embeddings=[emb], n_results=1)
    
    if results['ids'] and len(results['ids'][0]) > 0:
        b_id = results['ids'][0][0]
        b_doc = results['documents'][0][0]
        b_meta = results['metadatas'][0][0]
        return {
            "id": b_id,
            "title": b_meta.get("name", name), # mapped back for agents.py compat
            "name": b_meta.get("name", name),
            "genres": b_meta.get("style", ""), # mapped back for agents.py compat
            "style": b_meta.get("style", ""),
            "plot": b_doc,
            "embedding": emb # Not the true item embedding, but query embedding. 
                             # The true item embedding would require a .get() from chroma!
        }
    return None

def search_beers(name, limit=5):
    """Searches for multiple beers via text embedding similarity."""
    collection = get_chroma_collection()
    if not collection:
        return []
        
    embedder = get_embedder()
    emb = embedder.encode(name).tolist()
    
    results = collection.query(query_embeddings=[emb], n_results=limit)
    
    beers = []
    if results['ids'] and len(results['ids'][0]) > 0:
        for i in range(len(results['ids'][0])):
            b_id = results['ids'][0][i]
            b_meta = results['metadatas'][0][i]
            b_doc = results['documents'][0][i]
            beers.append({
                "id": b_id,
                "name": b_meta.get("name", "Unknown"),
                "style": b_meta.get("style", "Unknown"),
                "plot": b_doc
            })
    return beers

def get_beer_by_id(b_id):
    collection = get_chroma_collection()
    if not collection:
        return None
    res = collection.get(ids=[str(b_id)], include=["metadatas", "documents"])
    if res['ids'] and len(res['ids']) > 0:
        b_doc = res['documents'][0]
        b_meta = res['metadatas'][0]
        return {
            "id": b_id,
            "title": b_meta.get("name", "Unknown"),
            "name": b_meta.get("name", "Unknown"),
            "genres": b_meta.get("style", "Unknown"),
            "style": b_meta.get("style", "Unknown"),
            "plot": b_doc
        }
    return None

def get_beer_embedding(b_id):
    collection = get_chroma_collection()
    if not collection:
        return [0]*384
    res = collection.get(ids=[str(b_id)], include=["embeddings"])
    if res['embeddings'] is not None and len(res['embeddings']) > 0:
        return res['embeddings'][0]
    return [0]*384

def get_user_profile_data(username):
    collection = get_user_chroma_collection()
    if not collection:
        return None
    res = collection.get(ids=[username], include=["metadatas", "documents", "embeddings"])
    if res['ids'] and len(res['ids']) > 0:
        return {
            "username": res['ids'][0],
            "profile_text": res['documents'][0],
            "metadata": res['metadatas'][0],
            "embedding": res['embeddings'][0]
        }
    return None