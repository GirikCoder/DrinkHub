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
                except Exception as e:
                    pass
    except FileNotFoundError:
        print(f"File not found: {filepath}")

def normalize_rating(rating_str):
    if rating_str is None:
        return 0.0
    s_val = str(rating_str).strip()
    if '/' in s_val:
        # RateBeer format, e.g., 4/5, 6/10, 13/20
        parts = s_val.split('/')
        if len(parts) == 2:
            try:
                num = float(parts[0])
                denom = float(parts[1])
                if denom > 0:
                    # Normalize everything to out of 5
                    return round((num / denom) * 5.0, 2)
            except ValueError:
                pass
    try:
        val = float(s_val)
        return min(val, 5.0) # Ensure it doesn't exceed 5 just in case it was a raw 10 or 20 without '/'
    except ValueError:
        return 0.0

def main():
    base_dir = os.path.dirname(__file__)
    ratebeer_path = os.path.join(base_dir, "..", "ratebeer.json")
    beeradvocate_path = os.path.join(base_dir, "..", "beeradvocate.json")
    
    users_dir = os.path.join(base_dir, "..", "data", "users")
    os.makedirs(users_dir, exist_ok=True)
    
    users_data = {}
    
    # Process 50k from each to get 100k total
    for dataset_path in [ratebeer_path, beeradvocate_path]:
        print(f"Extracting 50k from {os.path.basename(os.path.dirname(dataset_path))}...")
        for record in process_dataset(dataset_path, limit=50000):
            profile_name = record.get('review/profileName')
            if not profile_name:
                continue
                
            # clean username for safe filename
            safe_username = re.sub(r'[^a-zA-Z0-9_\-]', '_', str(profile_name))
            
            if safe_username not in users_data:
                users_data[safe_username] = []
                
            review_info = {
                "beerId": record.get("beer/beerId"),
                "name": record.get("beer/name", "Unknown"),
                "appearance": normalize_rating(record.get('review/appearance')),
                "aroma": normalize_rating(record.get('review/aroma')),
                "palate": normalize_rating(record.get('review/palate')),
                "taste": normalize_rating(record.get('review/taste')),
                "overall": normalize_rating(record.get('review/overall')),
                "text": record.get('review/text', '').strip()
            }
            users_data[safe_username].append(review_info)
            
    print(f"Collected data for {len(users_data)} unique users.")
    print("Saving to individual JSON files in data/users/...")
    
    saved_count = 0
    for username, reviews in users_data.items():
        user_filepath = os.path.join(users_dir, f"{username}.json")
        with open(user_filepath, 'w', encoding='utf-8') as f:
            json.dump(reviews, f, indent=2)
        saved_count += 1
        
    print(f"Successfully saved {saved_count} user files.")

if __name__ == "__main__":
    main()
