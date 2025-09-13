from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from google import genai
from dotenv import load_dotenv
import os
from google.genai import types as genai_types
from PIL import Image
import io
import base64

load_dotenv()

app = FastAPI()
API_KEY = os.getenv("API_KEY")
client = genai.Client(api_key=API_KEY)

@app.post("/gemini/rate-outfit")
async def rate_outfit(image: UploadFile = File(...)):
    prompt = "Rate this outfit on a scale of 1 to 10, considering factors such as color coordination, style, and appropriateness for the occasion. Provide a brief explanation for your rating."
    
    # Read image bytes
    image_bytes = await image.read()
    
    try:
        # Use Pillow to validate and verify image
        pil_image = Image.open(io.BytesIO(image_bytes))
        
        # Check if format is supported BEFORE verify()
        if pil_image.format not in ["JPEG", "PNG", "WEBP"]:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported image format: {pil_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        
        # Verify it's actually an image by loading it
        pil_image.verify()
        
        # Re-open image after verify() since verify() corrupts the image object
        pil_image = Image.open(io.BytesIO(image_bytes))
        
        # Optional: Check image size constraints
        if pil_image.size[0] > 4096 or pil_image.size[1] > 4096:
            raise HTTPException(
                status_code=400,
                detail="Image too large. Maximum size is 4096x4096 pixels."
            )
        
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=400,
            detail="Invalid image file. Please upload a valid image."
        )
    
    try:
        # Convert to base64 for Gemini API
        image_b64 = base64.b64encode(image_bytes).decode('utf-8')
        
        # Continue with Gemini API call
        response = client.models.generate_content(
            model="gemini-2.5-flash",  # Fixed: Use existing model
            contents=[
                {
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": image.content_type,
                                "data": image_b64
                            }
                        }
                    ]
                }
            ]
        )
        
        return {"rating": response.text}
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error processing image with AI: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)