import os
import json
import glob

def add_user_counts():
    beer_dir = os.path.join("data", "beers")
    files = glob.glob(os.path.join(beer_dir, "*.json"))
    
    count = 0
    for f in files:
        with open(f, 'r', encoding='utf-8') as file:
            try:
                data = json.load(file)
            except:
                continue
        
        # We check the length of reviews to determine the number of users who rated this beer
        data["no_of_users"] = len(data.get("reviews", []))
            
        with open(f, 'w', encoding='utf-8') as file:
            json.dump(data, file, indent=2)
        count += 1
        
    print(f"Successfully added 'no_of_users' to {count} beer JSON files without needing to re-extract the whole dataset!")

if __name__ == "__main__":
    add_user_counts()
