import os
import json
import requests
import shutil

# --- CONFIGURATION ---
# Paths based on your screenshot structure
SOURCE_FOLDER = "../data/beers"
DEST_FOLDER = "../data/top_1000_beers_summarized"

# THE EXACT KEY IN YOUR JSON THAT HOLDS THE NUMBER OF USER RATINGS. CHANGE THIS IF NEEDED.
SORT_KEY = "no_of_users" 

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "llama3"
TARGET_COUNT = 1000

def get_summary_from_ollama(reviews_list):
    """Sends the reviews to your local GPU via Ollama."""
    combined_reviews = "\n\n".join(reviews_list)
    
    prompt = f"""
    You are an expert beer reviewer. Read the following user reviews for a beer and write a single, cohesive paragraph summarizing the overall consensus on its appearance, aroma, flavor, and mouthfeel.
    
    Reviews:
    {combined_reviews}
    
    Provide ONLY the summary paragraph. Do not include any introductory or concluding text.
    """

    payload = {
        "model": MODEL,
        "prompt": prompt,
        "stream": False 
    }

    try:
        response = requests.post(OLLAMA_URL, json=payload)
        response.raise_for_status()
        return response.json().get("response", "").strip()
    except Exception as e:
        print(f"Error communicating with Ollama: {e}")
        return None

def main():
    print("Phase 1: Scanning all 150,000+ files to find the top 1000...")
    
    if not os.path.exists(SOURCE_FOLDER):
        print(f"Error: Source folder {SOURCE_FOLDER} not found.")
        return

    # Create destination folder if it doesn't exist
    os.makedirs(DEST_FOLDER, exist_ok=True)

    beer_files_data = []
    
    # Fast scan of all files
    for filename in os.listdir(SOURCE_FOLDER):
        if filename.endswith('.json'):
            filepath = os.path.join(SOURCE_FOLDER, filename)
            try:
                with open(filepath, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    
                    # Extract the rating count (default to 0 if key is missing)
                    rating_count = int(data.get(SORT_KEY, 0))
                    
                    beer_files_data.append({
                        "filename": filename,
                        "filepath": filepath,
                        "rating_count": rating_count
                    })
            except Exception as e:
                pass # Skip corrupted JSONs if any exist

    # Sort descending by rating count and grab top 1000
    beer_files_data.sort(key=lambda x: x['rating_count'], reverse=True)
    top_1000 = beer_files_data[:TARGET_COUNT]
    
    print(f"Found and sorted files. Highest rating count is {top_1000[0]['rating_count']}.")
    print(f"\nPhase 2: Processing the top {len(top_1000)} files with Ollama...")

    for count, item in enumerate(top_1000, 1):
        dest_filepath = os.path.join(DEST_FOLDER, item['filename'])
        
        # Skip if already processed (so you can pause/resume the script safely)
        if os.path.exists(dest_filepath):
            print(f"[{count}/{TARGET_COUNT}] Skipping {item['filename']} - already exists in new folder.")
            continue

        print(f"[{count}/{TARGET_COUNT}] Summarizing {item['filename']} (Ratings: {item['rating_count']})...")
        
        with open(item['filepath'], 'r', encoding='utf-8') as f:
            data = json.load(f)

        if "reviews" in data and data["reviews"]:
            summary = get_summary_from_ollama(data["reviews"])
            
            if summary:
                data["llm_summary"] = summary
                
                # Save to the NEW folder
                with open(dest_filepath, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2)
            else:
                print(f"Failed to generate summary for {item['filename']}")
        else:
            print(f"[{count}/{TARGET_COUNT}] No reviews found in {item['filename']}, just copying over.")
            shutil.copy(item['filepath'], dest_filepath)

    print("\nBatch processing complete! Your top 1,000 summarized files are in the new folder.")

if __name__ == "__main__":
    main()