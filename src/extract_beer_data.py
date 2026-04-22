import ast
import json
import os
import re

def process_dataset(filepath, limit=50000):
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
    
    beers_dir = os.path.join(base_dir, "..", "data", "beers")
    os.makedirs(beers_dir, exist_ok=True)
    
    beers_data = {}
    
    # Process 50k from each to get 100k total
    for dataset_path in [ratebeer_path, beeradvocate_path]:
        print(f"Extracting 50k from {os.path.basename(dataset_path)}...")
        for record in process_dataset(dataset_path, limit=50000):
            beer_id = record.get("beer/beerId")
            if not beer_id:
                continue
                
            safe_id = re.sub(r'[^a-zA-Z0-9_\-]', '_', str(beer_id))
            
            if safe_id not in beers_data:
                beers_data[safe_id] = {
                    "id": safe_id,
                    "name": record.get("beer/name", "Unknown"),
                    "style": record.get("beer/style", "Unknown"),
                    "abv": record.get("beer/ABV", "Unknown"),
                    "ratings": {"appearance": [], "aroma": [], "palate": [], "taste": [], "overall": []},
                    "reviews": []
                }
            
            b = beers_data[safe_id]
            b["ratings"]["appearance"].append(normalize_rating(record.get('review/appearance')))
            b["ratings"]["aroma"].append(normalize_rating(record.get('review/aroma')))
            b["ratings"]["palate"].append(normalize_rating(record.get('review/palate')))
            b["ratings"]["taste"].append(normalize_rating(record.get('review/taste')))
            b["ratings"]["overall"].append(normalize_rating(record.get('review/overall')))
            
            text = record.get('review/text', '').strip()
            if text:
                b["reviews"].append(text)
                
    print(f"Collected data for {len(beers_data)} unique beers.")
    print("Calculating averages and saving to individual JSON files in data/beers/...")
    
    saved_count = 0
    for b_id, data in beers_data.items():
        # Calculate averages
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
            "no_of_users": len(data["reviews"]),    
            "reviews": data["reviews"] # keep all reviews locally, LLM context limited later
        }
        
        filepath = os.path.join(beers_dir, f"{b_id}.json")
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(final_doc, f, indent=2)
        saved_count += 1
        
    print(f"Successfully saved {saved_count} beer files.")

if __name__ == "__main__":
    main()
