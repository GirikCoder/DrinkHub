import ast
import json
import os
import chromadb
from sentence_transformers import SentenceTransformer

def process_dataset(filepath, limit=100000):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            count = 0
            for line in f:
                if count >= limit:
                    break
                line = line.strip()
                if not line:
                    continue
                try:
                    record = ast.literal_eval(line)
                    yield record
                    count += 1
                except Exception as e:
                    # Ignore parsing errors for individual lines
                    pass
    except FileNotFoundError:
        print(f"File not found: {filepath}")

def build_beer_database():
    base_dir = os.path.dirname(__file__)
    ratebeer_path = os.path.join(base_dir, "..", "ratebeer.json", "ratebeer.json")
    beeradvocate_path = os.path.join(base_dir, "..", "beeradvocate.json", "beeradvocate.json")
    
    cache_path = os.path.join(base_dir, "..", "data", "users_cache.json")
    chroma_db_dir = os.path.join(base_dir, "..", "data", "chroma_db")
    
    os.makedirs(os.path.join(base_dir, "..", "data"), exist_ok=True)
    
    users_cache = {}
    beers = {}
    
    # Process both datasets (100k each)
    for dataset_path in [ratebeer_path, beeradvocate_path]:
        print(f"Processing {dataset_path}...")
        for record in process_dataset(dataset_path, limit=100000):
            profile_name = record.get('review/profileName')
            beer_id = record.get('beer/beerId')
            
            if profile_name and beer_id:
                if profile_name not in users_cache:
                    users_cache[profile_name] = []
                # Append rating
                overall = record.get('review/overall', '0')
                try:
                    rating_val = float(str(overall).split('/')[0]) if '/' in str(overall) else float(overall)
                except:
                    rating_val = 0.0
                users_cache[profile_name].append({
                    "beerId": beer_id,
                    "rating": rating_val
                })
                
            if beer_id and beer_id not in beers:
                beers[beer_id] = {
                    "name": record.get('beer/name', 'Unknown'),
                    "style": record.get('beer/style', 'Unknown'),
                    "abv": record.get('beer/ABV', 'Unknown'),
                    "reviews": []
                }
            
            # Add up to 5 reviews to form the "plot" equivalent
            if beer_id and len(beers[beer_id]["reviews"]) < 5:
                text = record.get('review/text', '').strip()
                if text:
                    beers[beer_id]["reviews"].append(text)
    
    print(f"Saving users_cache.json with {len(users_cache)} users...")
    with open(cache_path, 'w', encoding='utf-8') as f:
        json.dump(users_cache, f)
        
    print("Initializing ChromaDB...")
    client = chromadb.PersistentClient(path=chroma_db_dir)
    collection_name = "beer_collection"
    
    try:
        client.delete_collection(name=collection_name)
    except:
        pass
    
    collection = client.create_collection(name=collection_name)
    
    print("Loading embedding model...")
    embedder = SentenceTransformer('all-MiniLM-L6-v2')
    
    ids = []
    documents = []
    embeddings = []
    metadatas = []
    
    print(f"Embedding {len(beers)} unique beers into ChromaDB...")
    count = 0
    for b_id, b_data in beers.items():
        name = b_data['name']
        style = b_data['style']
        abv = b_data['abv']
        rev_text = " || ".join(b_data['reviews'])[:1000] # Limit char length for embeddings
        
        rich_text = f"Beer: {name}. Style: {style}. ABV: {abv}. Reviews: {rev_text}"
        emb = embedder.encode(rich_text).tolist()
        
        ids.append(str(b_id))
        documents.append(rich_text)
        embeddings.append(emb)
        metadatas.append({
            "name": name,
            "style": style,
            "abv": str(abv)
        })
        
        count += 1
        if count % 1000 == 0:
            print(f"Added {count} beers...")
            
    # Add to Chroma in batches to avoid memory overflow
    batch_size = 5000
    for i in range(0, len(ids), batch_size):
        collection.add(
            ids=ids[i:i+batch_size],
            documents=documents[i:i+batch_size],
            embeddings=embeddings[i:i+batch_size],
            metadatas=metadatas[i:i+batch_size]
        )
        print(f"ChromaDB batch {i} to {i+batch_size} stored.")

    print("Data prep complete! Vectors stored in ChromaDB.")

if __name__ == "__main__":
    build_beer_database()