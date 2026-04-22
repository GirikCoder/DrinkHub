import ast
import json
import os
import re
import shutil
from collections import defaultdict

def process_dataset(filepath, limit=None):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            count = 0
            for line in f:
                if limit and count >= limit:
                    break
                line = line.strip()
                if not line:
                    continue
                try:
                    record = ast.literal_eval(line)
                    yield record
                    count += 1
                except Exception:
                    pass
    except FileNotFoundError:
        print(f"File not found: {filepath}")

def normalize_rating(rating_str):
    if rating_str is None:
        return 0.0
    s_val = str(rating_str).strip()
    if '/' in s_val:
        parts = s_val.split('/')
        if len(parts) == 2:
            try:
                num = float(parts[0])
                denom = float(parts[1])
                if denom > 0:
                    return round((num / denom) * 5.0, 2)
            except ValueError:
                pass
    try:
        val = float(s_val)
        return min(val, 5.0)
    except ValueError:
        return 0.0

def main():
    base_dir = os.path.dirname(__file__)
    ratebeer_path = os.path.join(base_dir, "..", "ratebeer.json")
    beeradvocate_path = os.path.join(base_dir, "..", "beeradvocate.json")
    
    users_dir = os.path.join(base_dir, "..", "data", "users")
    beers_dir = os.path.join(base_dir, "..", "data", "beers")
    
    # Process up to 500k records from each file to ensure we get a dense dataset without taking 4 hours
    process_limit = 500000 
    
    # Clean folders
    print("Cleaning output directories...")
    if os.path.exists(users_dir): shutil.rmtree(users_dir)
    if os.path.exists(beers_dir): shutil.rmtree(beers_dir)
    os.makedirs(users_dir, exist_ok=True)
    os.makedirs(beers_dir, exist_ok=True)
    
    user_counts = defaultdict(int)
    beer_counts = defaultdict(int)
    
    print(f"Pass 1: Counting global frequencies (scanning top {process_limit} rows from each dataset)...")
    for dataset_path in [ratebeer_path, beeradvocate_path]:
        print(f" Scanning {os.path.basename(dataset_path)}...")
        for i, record in enumerate(process_dataset(dataset_path, limit=process_limit)):
            if i > 0 and i % 100000 == 0:
                print(f"   Processed {i} rows...")
            u_name = record.get("review/profileName")
            b_id = record.get("beer/beerId")
            if u_name: user_counts[u_name] += 1
            if b_id: beer_counts[b_id] += 1

    print("Sorting to find the absolute Top 10,000...")
    top_users = sorted(user_counts.items(), key=lambda x: x[1], reverse=True)[:10000]
    top_beers = sorted(beer_counts.items(), key=lambda x: x[1], reverse=True)[:10000]
    
    top_user_set = set([u[0] for u in top_users])
    top_beer_set = set([b[0] for b in top_beers])
    
    print(f"Top user min reviews to make the cut: {top_users[-1][1] if top_users else 0}")
    print(f"Top beer min reviews to make the cut: {top_beers[-1][1] if top_beers else 0}")
    del user_counts
    del beer_counts
    
    print("Pass 2: Extracting dataset for Top 10k entities...")
    user_data_map = defaultdict(list)
    beer_data_map = {}
    
    for b_id in top_beer_set:
        safe_id = re.sub(r'[^a-zA-Z0-9_\-]', '_', str(b_id))
        beer_data_map[safe_id] = {
            "id": safe_id,
            "name": "Unknown",
            "style": "Unknown",
            "abv": "Unknown",
            "ratings": {"appearance": [], "aroma": [], "palate": [], "taste": [], "overall": []},
            "reviews": []
        }
    
    for dataset_path in [ratebeer_path, beeradvocate_path]:
        print(f" Extracting from {os.path.basename(dataset_path)}...")
        for i, record in enumerate(process_dataset(dataset_path, limit=process_limit)):
            if i > 0 and i % 100000 == 0:
                print(f"   Processed {i} rows...")
                
            u_name = record.get("review/profileName")
            b_id = record.get("beer/beerId")
            
            # user logic
            if u_name in top_user_set:
                safe_username = re.sub(r'[^a-zA-Z0-9_\-]', '_', str(u_name))
                review_info = {
                    "beerId": b_id,
                    "name": record.get("beer/name", "Unknown"),
                    "appearance": normalize_rating(record.get('review/appearance')),
                    "aroma": normalize_rating(record.get('review/aroma')),
                    "palate": normalize_rating(record.get('review/palate')),
                    "taste": normalize_rating(record.get('review/taste')),
                    "overall": normalize_rating(record.get('review/overall')),
                    "text": record.get('review/text', '').strip()
                }
                user_data_map[safe_username].append(review_info)
                
            # beer logic
            if b_id in top_beer_set:
                safe_id = re.sub(r'[^a-zA-Z0-9_\-]', '_', str(b_id))
                b = beer_data_map[safe_id]
                
                # capture metadata
                if b["name"] == "Unknown":
                    b["name"] = record.get("beer/name", "Unknown")
                    b["style"] = record.get("beer/style", "Unknown")
                    b["abv"] = record.get("beer/ABV", "Unknown")
                    
                b["ratings"]["appearance"].append(normalize_rating(record.get('review/appearance')))
                b["ratings"]["aroma"].append(normalize_rating(record.get('review/aroma')))
                b["ratings"]["palate"].append(normalize_rating(record.get('review/palate')))
                b["ratings"]["taste"].append(normalize_rating(record.get('review/taste')))
                b["ratings"]["overall"].append(normalize_rating(record.get('review/overall')))
                
                text = record.get('review/text', '').strip()
                if text:
                    b["reviews"].append(text)
                    
    print(f"Pass 2 Complete. Saving Users ({len(user_data_map)})...")
    saved_users = 0
    for u_id, reviews in user_data_map.items():
        filepath = os.path.join(users_dir, f"{u_id}.json")
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(reviews, f, indent=2)
        saved_users += 1
    print(f"Successfully saved {saved_users} user files.")
    
    print(f"Saving Beers ({len(beer_data_map)})...")
    saved_beers = 0
    for b_id, data in beer_data_map.items():
        # Only save beers that actually got extracted (safeguard)
        if not data["ratings"]["overall"]:
            continue
            
        avg_data = {}
        for metric, values in data["ratings"].items():
            valid_vals = [v for v in values if v > 0]
            if valid_vals:
                avg_data[metric] = round(sum(valid_vals) / len(valid_vals), 2)
            else:
                avg_data[metric] = 0.0
                
        final_doc = {
            "id": data["id"],
            "name": data["name"],
            "style": data["style"],
            "abv": data["abv"],
            "averages": avg_data,
            "reviews": data["reviews"]
        }
        
        filepath = os.path.join(beers_dir, f"{b_id}.json")
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(final_doc, f, indent=2)
        saved_beers += 1
    print(f"Successfully saved {saved_beers} beer files.")

if __name__ == "__main__":
    main()
