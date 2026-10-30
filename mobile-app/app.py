import base64
import io
import json
import os
import re
from typing import List

import numpy as np
import onnxruntime as ort
import pandas as pd
from fastapi import FastAPI, HTTPException
from huggingface_hub import hf_hub_download
from PIL import Image
from pydantic import BaseModel

app = FastAPI(title="AnchorAI Full Assessment API")

# ==============================
# CONFIG & PATHS
# ==============================
HF_TOKEN = os.environ.get("HF_TOKEN")

REPO_ID_STRUCT = "mrkbcn04/AnchorAI_Structural"
CSV_PATH = "Hazard Classification for LLM Structural.csv"
CLASS_MAP = "struct_class_mapping.json"

# ==============================
# 1. LOAD JSON & CSV
# ==============================
hazards = []
try:
    with open(CLASS_MAP, "r") as f:
        data = json.load(f)
        hazards = data.get("hazards", [])
    print(f"✅ Structural hazards loaded: {len(hazards)} classes")
except Exception as e:
    print(f"⚠️ Error Struct JSON: {e}")

hazard_df = None
try:
    if os.path.exists(CSV_PATH):
        hazard_df = pd.read_csv(CSV_PATH, encoding='latin-1')
        hazard_df.columns = hazard_df.columns.str.strip()
        
        hazard_df['Hazard Classification'] = (
            hazard_df['Hazard Classification']
            .replace(r'^\s*$', pd.NA, regex=True)
            .ffill()
        )

        def normalize_key(series):
            return (
                series.astype(str)
                .str.replace("_",    " ", regex=False)
                .str.replace("-",    " ", regex=False)
                .str.replace("\x96", " ", regex=False)
                .str.replace(r'\s+', " ", regex=True)
                .str.strip()
                .str.lower()
            )

        hazard_df['_match_key'] = normalize_key(hazard_df['Hazard Classification'])
        print(f"✅ CSV loaded successfully. Unique keys: {len(hazard_df['_match_key'].dropna().unique())}")
    else:
        print(f"⚠️ CSV file not found at: {CSV_PATH}")
except Exception as e:
    print(f"⚠️ Error loading Hazard CSV: {e}")

LABEL_TO_CSV_MAP = {
    "excellent no visible surface issues": "excellent condition",
    "not classified pii face":             "not classified ppi face",
}

def normalize_label(text: str) -> str:
    return text.replace("_", " ").replace("-", " ").replace("\x96", " ").strip().lower()

def lookup_csv_data(label_text: str, structure_type: str = "None", df: pd.DataFrame = None):
    active_df = df if df is not None else hazard_df
    if active_df is None:
        return None

    raw_normalized = normalize_label(label_text)
    raw_normalized = re.sub(r'\s+', ' ', raw_normalized)
    clean_label = LABEL_TO_CSV_MAP.get(raw_normalized, raw_normalized)

    match = pd.DataFrame()
    if structure_type and structure_type.lower() not in ("none", "unknown", ""):
        specific_key = f"{clean_label} ({structure_type.lower()})"
        match = active_df[active_df['_match_key'] == specific_key]

    if match.empty:
        match = active_df[active_df['_match_key'] == clean_label]

    if match.empty:
        partial = active_df[active_df['_match_key'].str.contains(clean_label, na=False, regex=False)]
        if not partial.empty:
            match = partial
        else:
            return None

    def get_values(col_name: str):
        return match[col_name].dropna().astype(str).str.strip().replace("", pd.NA).dropna().tolist()

    result = {
        "definition": " ".join(get_values("Definition")) if get_values("Definition") else None,
        "causes":     "\n".join(f"- {v}" for v in get_values("Possible Causes")) if get_values("Possible Causes") else None,
        "effects":    "\n".join(f"- {v}" for v in get_values("Possible Effects")) if get_values("Possible Effects") else None,
        "actions":    "\n".join(f"- {v}" for v in get_values("Recommended Actions")) if get_values("Recommended Actions") else None,
    }
    return result

# ==============================
# 2. LOAD ONNX MODELS
# ==============================
def load_hf_onnx_model(repo_id, filename):
    print(f"\n[INIT] Downloading/Loading {filename} from HuggingFace...")
    try:
        path = hf_hub_download(repo_id=repo_id, filename=filename, token=HF_TOKEN)
        session = ort.InferenceSession(path, providers=["CPUExecutionProvider"])
        output_name = session.get_outputs()[1].name if len(session.get_outputs()) > 1 else session.get_outputs()[0].name
        input_name = session.get_inputs()[0].name
        print(f"✅ Model loaded: {repo_id}/{filename}")
        return session, input_name, output_name
    except Exception as e:
        print(f"⚠️ Model load failed ({repo_id}): {e}")
        return None, None, None

struct_session, struct_in, struct_out = load_hf_onnx_model(REPO_ID_STRUCT, "struct_combined_model.onnx")

# ==============================
# ONNX / PIL PREPROCESS
# ==============================
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

def process_base64_image(b64_str):
    try:
        # Decode the base64 string
        img_data = base64.b64decode(b64_str)
        # Open the image using PIL and ensure it's RGB
        image = Image.open(io.BytesIO(img_data)).convert('RGB')
        
        # Resize using PIL instead of cv2
        image = image.resize((224, 224))
        
        # Convert to numpy array and normalize
        img_float = np.array(image).astype(np.float32) / 255.0
        img_norm = (img_float - MEAN) / STD
        
        # Transpose for PyTorch/ONNX format (Channels, Height, Width)
        img_trans = np.transpose(img_norm, (2, 0, 1))
        
        # Add batch dimension
        return np.expand_dims(img_trans, axis=0)
        
    except Exception as e:
        raise ValueError(f"Image processing failed: {str(e)}")

def softmax(x):
    e = np.exp(x - np.max(x))
    return e / np.sum(e)

def parse_condition(h):
    h = h.lower()
    if "not classified" in h or "undefined" in h: return "Not Classified"
    if "excellent" in h: return "Excellent"
    if "good" in h: return "Good"
    if "poor" in h: return "Poor"
    return "Need Professional Intervention"

def clean_issue(hazard_label):
    prefixes = ["Excellent-", "Good-", "Poor-", "Professional-", "Not Classified-"]
    for p in prefixes:
        if hazard_label.startswith(p):
            return hazard_label.replace(p, "").strip()
    return hazard_label.strip()

# ==============================
# SCORING & ASSESSMENT LOGIC
# ==============================
SCORE = {
    "Excellent":                     100,
    "Good":                           75,
    "Poor":                           50,
    "Need Professional Intervention": 25,
    "Not Classified":                 0
}

STRUCTURE_WEIGHT = {
    "Post":    5,
    "Beam":    4,
    "Wall":    3,
    "Ceiling": 2,
    "Floor":   1
}

CRITICAL_CAPS = [
    ("Post",    "Need Professional Intervention", "Need Professional Intervention"),
    ("Post",    "Poor",                           "Poor Condition"),
    ("Beam",    "Need Professional Intervention", "Need Professional Intervention"),
    ("Beam",    "Poor",                           "Poor Condition"),
    ("Wall",    "Need Professional Intervention", "Poor Condition"),
    ("Wall",    "Poor",                           "Good Condition"),
    ("Ceiling", "Need Professional Intervention", "Good Condition"),
    ("Floor",   "Need Professional Intervention", "Good Condition"),
]

STATUS_RANK = {
    "Excellent Condition":            4,
    "Good Condition":                 3,
    "Poor Condition":                 2,
    "Need Professional Intervention": 1
}

RANK_TO_STATUS = {v: k for k, v in STATUS_RANK.items()}

def final_status(captured_data):
    total_weight = 0
    weighted_sum = 0
    
    # Filter out unclassified images from the scoring logic
    valid_data = [c for c in captured_data if c["condition"] != "Not Classified"]
    
    if not valid_data:
        return "Not Classified"

    for c in valid_data:
        w = STRUCTURE_WEIGHT.get(c["structure"], 1)
        weighted_sum += SCORE[c["condition"]] * w
        total_weight += w

    avg = weighted_sum / total_weight if total_weight > 0 else 0

    if avg >= 90:
        base_status = "Excellent Condition"
    elif avg >= 65:
        base_status = "Good Condition"
    elif avg >= 40:
        base_status = "Poor Condition"
    else:
        base_status = "Need Professional Intervention"

    final_rank = STATUS_RANK[base_status]
    triggered_caps = []
    
    for c in valid_data:
        for (cap_struct, cap_cond, max_status) in CRITICAL_CAPS:
            if c["structure"] == cap_struct and c["condition"] == cap_cond:
                cap_rank = STATUS_RANK[max_status]
                if cap_rank < final_rank:
                    final_rank = cap_rank
                    triggered_caps.append(f"{cap_struct} [{cap_cond}] capped to '{max_status}'")

    return {
        "status": RANK_TO_STATUS[final_rank],
        "critical_overrides": triggered_caps
    }

# ==============================
# PYDANTIC SCHEMAS
# ==============================
class AssessmentPhoto(BaseModel):
    image_base64: str
    floor: int
    room: int
    room_type: str
    structure: str

class FullAssessmentRequest(BaseModel):
    building_type: str
    photos: List[AssessmentPhoto]

# ==============================
# API ENDPOINTS
# ==============================
@app.get("/")
def home():
    return {"status": "AnchorAI Full Assessment API is running"}

@app.post("/predict/full_assessment")
def full_assessment(request: FullAssessmentRequest):
    if not struct_session:
        raise HTTPException(status_code=500, detail="Structural Model failed to load.")
    
    if not request.photos:
        raise HTTPException(status_code=400, detail="No photos provided in the request.")

    captured_data = []
    photo_results = []

    # 1. Process each photo
    for idx, photo in enumerate(request.photos, 1):
        try:
            inp = process_base64_image(photo.image_base64)
            haz = struct_session.run([struct_out], {struct_in: inp})[0]
            probs = softmax(haz[0])
            pred_idx = int(np.argmax(probs))
            
            hazard_name = hazards[pred_idx] if 0 <= pred_idx < len(hazards) else "Unknown Class"
            condition = parse_condition(hazard_name)
            issue = clean_issue(hazard_name)

            kb_data = lookup_csv_data(hazard_name, structure_type=photo.structure, df=hazard_df)

            data_entry = {
                "id": idx,
                "floor": photo.floor,
                "room": photo.room,
                "room_type": photo.room_type,
                "structure": photo.structure,
                "building_type": request.building_type,
                "condition": condition,
                "issue": issue,
                "hazard_raw": hazard_name
            }
            
            captured_data.append(data_entry)
            
            # Format output specifically for the mobile app response
            photo_results.append({
                "photo_id": idx,
                "location": f"Floor {photo.floor}, Room {photo.room} ({photo.room_type})",
                "structure": photo.structure,
                "prediction": hazard_name,
                "condition": condition,
                "issue": issue,
                "knowledge_base": kb_data or "No reference data found in CSV"
            })
            
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error processing photo {idx}: {str(e)}")

    # 2. Calculate Final Status
    status_result = final_status(captured_data)
    if isinstance(status_result, str):
        overall_status = status_result
        overrides = []
    else:
        overall_status = status_result["status"]
        overrides = status_result["critical_overrides"]

    # 3. Compile the final response payload (LLM Generation Removed)
    return {
        "building_type": request.building_type,
        "total_photos_processed": len(request.photos),
        "overall_status": overall_status,
        "critical_overrides_applied": overrides,
        "detailed_photo_analysis": photo_results
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=7860)