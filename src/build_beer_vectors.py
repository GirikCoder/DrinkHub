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

def build_beer_vectors(limit=50):
    base_dir = os.path.dirname(__file__)
    beers_dir = os.path.join(base_dir, "..", "data", "beers")
    chroma_db_dir = os.path.join(base_dir, "..", "data", "chroma_db")
    
    if not os.path.exists(beers_dir):
        print(f"Beers directory not found at {beers_dir}. Please run extract_beer_data.py first.")
        return
        
    print("Initializing ChromaDB beer collection...")
    db_client = chromadb.PersistentClient(path=chroma_db_dir)
    collection_name = "beer_collection"
    
    try:
        collection = db_client.get_or_create_collection(name=collection_name)
    except Exception:
        collection = db_client.create_collection(name=collection_name)
        
    print("Loading embedding model...")
    embedder = SentenceTransformer('all-MiniLM-L6-v2')
    
    beer_files = [f for f in os.listdir(beers_dir) if f.endswith('.json')]
    print(f"Found {len(beer_files)} beer files.")
    
    count = 0
    for filename in beer_files:
        if count >= limit:
            break
            
        beer_id = filename.replace('.json', '')
        
        # Check if already processed
        existing = collection.get(ids=[beer_id], include=["embeddings"])
        if existing.get('embeddings') is not None and len(existing['embeddings']) > 0:
            print(f"Skipping {beer_id}, already in database.")
            continue
            
        file_path = os.path.join(beers_dir, filename)
        
        with open(file_path, 'r', encoding='utf-8') as f:
            b_data = json.load(f)
            
        print(f"Processing beer: {b_data['name']} (ID: {beer_id})...")
        
        # Select first 10 reviews
        sample_reviews = b_data.get('reviews', [])[:10]
        reviews_context = "\n".join([f"- {r[:200]}..." for r in sample_reviews])
        
        avgs = b_data.get('averages', {})
        stats = f"Overall: {avgs.get('overall', 0)}/5, Taste: {avgs.get('taste', 0)}/5, Aroma: {avgs.get('aroma', 0)}/5, Appearance: {avgs.get('appearance', 0)}/5, Palate: {avgs.get('palate', 0)}/5"
        
        prompt = (
            f"You are a Master Cicerone evaluating a beer.\n"
            f"Beer Name: {b_data['name']}\n"
            f"Style: {b_data['style']}\n"
            f"ABV: {b_data['abv']}\n"
            f"Community Ratings: {stats}\n"
            f"Sample Reviews:\n{reviews_context}\n\n"
            f"Based on this data, write a concise, dense paragraph summarizing the physical appearance, aroma, flavor profile, and palate of this beer. "
            f"Do not include a greeting or title, just start the summary describing the beer."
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
            
            # Save the summarized profile and trim reviews directly in the json
            b_data['reviews'] = sample_reviews # keep only top 10
            b_data['llm_summary'] = profile_text
            with open(file_path, 'w', encoding='utf-8') as fw:
                json.dump(b_data, fw, indent=2)
            
            # Store in ChromaDB
            collection.upsert(
                ids=[beer_id],
                documents=[profile_text],
                embeddings=[emb],
                metadatas=[{
                    "name": str(b_data.get('name', 'Unknown')),
                    "style": str(b_data.get('style', 'Unknown')),
                    "abv": str(b_data.get('abv', 'Unknown')),
                    "review_count": len(b_data.get('reviews', []))
                }]
            )
            print(f" -> Successfully saved vector and updated JSON for {b_data['name']}.")
            
            count += 1
            time.sleep(2.0)
            
        except Exception as e:
            print(f" -> Error processing {beer_id}: {e}")
            print("    -> Sleeping for 60 seconds to reset Token limits...")
            time.sleep(60.0)
            
    print(f"Finished processing {count} beers.")

if __name__ == "__main__":
    build_beer_vectors(limit=1000)
