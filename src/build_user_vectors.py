import os
import json
import time
from dotenv import load_dotenv
from groq import Groq
import chromadb
from sentence_transformers import SentenceTransformer

# Load Environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def build_user_vectors(limit=50):
    base_dir = os.path.dirname(__file__)
    users_dir = os.path.join(base_dir, "..", "data", "users")
    chroma_db_dir = os.path.join(base_dir, "..", "data", "chroma_db")
    
    if not os.path.exists(users_dir):
        print(f"Users directory not found at {users_dir}. Please run extract_user_data.py first.")
        return
        
    print("Initializing ChromaDB user collection...")
    db_client = chromadb.PersistentClient(path=chroma_db_dir)
    collection_name = "user_profiles_collection"
    
    try:
        collection = db_client.get_or_create_collection(name=collection_name)
    except Exception as e:
        collection = db_client.create_collection(name=collection_name)
        
    print("Loading embedding model...")
    embedder = SentenceTransformer('all-MiniLM-L6-v2')
    
    user_files = [f for f in os.listdir(users_dir) if f.endswith('.json')]
    print(f"Found {len(user_files)} user files.")
    
    count = 0
    for filename in user_files:
        if count >= limit:
            break
            
        username = filename.replace('.json', '')
        
        # Check if already processed to avoid wasting API tokens
        existing = collection.get(ids=[username], include=["embeddings"])
        if existing.get('embeddings') is not None and len(existing['embeddings']) > 0:
            print(f"Skipping {username}, already in database.")
            continue
            
        file_path = os.path.join(users_dir, filename)
        
        with open(file_path, 'r', encoding='utf-8') as f:
            reviews = json.load(f)
            
        if not reviews:
            continue
            
        print(f"Processing user: {username} ({len(reviews)} reviews)...")
        
        # Prepare context for the prompt
        reviews_context = ""
        for r in reviews[:10]: # limit to 10 reviews for context
            reviews_context += f"- {r.get('name', 'Unknown Beer')}: Overall {r.get('overall', 0)}/5. Text: {r.get('text', '')[:100]}\n"
            
        prompt = (
            f"You are an expert beer analyst. A user named '{username}' has submitted the following reviews:\n"
            f"{reviews_context}\n"
            f"Based on this history, write a concise user profile summarizing their palate, flavor preferences, and the types of beers they enjoy. "
            f"Write as exactly one single dense paragraph."
        )
        
        try:
            response = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3
            )
            profile_text = response.choices[0].message.content.strip()
            
            # Embed the generated profile
            emb = embedder.encode(profile_text).tolist()
            
            # Update user JSON directly with the summary and trimmed top 10 reviews
            if isinstance(reviews, list):
                updated_json = {
                    "llm_user_summary": profile_text,
                    "history": reviews[:10]
                }
            else:
                updated_json = reviews
                updated_json["llm_user_summary"] = profile_text
                updated_json["history"] = reviews.get("history", [])[:10]
                
            with open(file_path, 'w', encoding='utf-8') as fw:
                json.dump(updated_json, fw, indent=2)
                
            # Store in ChromaDB
            collection.upsert(
                ids=[username],
                documents=[profile_text],
                embeddings=[emb],
                metadatas=[{"username": username, "review_count": len(reviews)}]
            )
            print(f" -> Successfully saved embedding for {username}.")
            
            count += 1
            
            time.sleep(2.0)
            
        except Exception as e:
            print(f" -> Error processing {username}: {e}")
            print("    -> Sleeping for 60 seconds to reset Token limits...")
            time.sleep(60.0) # Wait for tokens to refresh
            
    print(f"Finished processing {count} users.")

if __name__ == "__main__":
    build_user_vectors(limit=1000)
