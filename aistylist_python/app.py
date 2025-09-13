from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from google import genai
from dotenv import load_dotenv
import os
from google.genai import types as genai_types
from PIL import Image
import io
import base64

from pydantic import BaseModel

load_dotenv()

app = FastAPI()
API_KEY = os.getenv("API_KEY")
client = genai.Client(api_key=API_KEY)

@app.post("/gemini/rate-outfit")
async def rate_outfit(image: UploadFile = File(...)):
    prompt = """You are an expert fashion consultant and stylist with deep knowledge of modern fashion trends, color theory, and style principles. Analyze the outfit in the uploaded image and provide a comprehensive assessment.

**STRUCTURE YOUR RESPONSE EXACTLY AS FOLLOWS:**

**Rating: X/10**

**Explanation:**
Provide a detailed analysis of the outfit covering:
- Color coordination and harmony
- Style coherence and aesthetic appeal
- Appropriateness for different occasions
- Overall visual impact and modern fashion relevance

**Critique of Shortcomings:**
Honestly identify any weaknesses or areas for improvement:
- Color clashes or mismatches
- Style inconsistencies
- Fit or proportion issues
- Any elements that detract from the overall look

**Styling Suggestions:**
Provide specific recommendations for:
- How to improve the current outfit
- Alternative pieces that would enhance the look
- Occasion-specific modifications
- Accessories that would complement the ensemble

Be objective, honest, and constructive in your feedback. Use professional fashion terminology while remaining accessible. Focus on actionable insights that help improve the wearer's style."""
    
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
class ColorRequest(BaseModel):
    colors:list[str]

@app.post("/gemini/rate-color-coherence")
async def rate_color_list(request: ColorRequest):
    print(f"Received request: {request}")
    print(f"Colors: {request.colors}")
    
    try:
        # Convert hex codes to natural language names for the prompt
        color_descriptions = []
        for color in request.colors:
            if color.startswith('#'):
                # Keep hex for reference but we'll ask AI to interpret
                color_descriptions.append(f"the color {color}")
            else:
                color_descriptions.append(color)
        
        colors_text = ", ".join(color_descriptions)
        
        prompt = f"""You are an expert color theorist and fashion stylist specializing in color harmony and coordination. Analyze the following color palette for fashion applications: {colors_text}

**IMPORTANT FORMATTING REQUIREMENTS:**
- Convert all hex codes to their natural color names (e.g., #ff0000 = red, #a78bfa = light purple/lavender)
- Do NOT include any hex codes in your response
- Structure your response with clear sections using the format below

**STRUCTURE YOUR RESPONSE EXACTLY AS FOLLOWS:**

**Rating: X/10**

**Explanation:**
Provide a comprehensive analysis covering:
- Color theory principles (complementary, analogous, triadic relationships)
- Visual harmony and balance of the palette
- Mood and psychological impact of the color combination
- Versatility across different occasions and seasons
- Modern fashion relevance and trend alignment

**Critique of Shortcomings:**
Honestly assess potential weaknesses:
- Any color clashes or discordant combinations
- Limitations in versatility or occasion appropriateness
- Risk of monotony or lack of visual interest
- Potential styling challenges

**Color-to-Piece Suggestions:**

Provide specific recommendations for each color in the palette:

1. **[Color Name]:** [Describe the color without hex codes]
   * **Garment:** [Specific garment suggestions and reasoning]

2. **[Color Name]:** [Describe the color without hex codes]
   * **Garment:** [Specific garment suggestions and reasoning]

[Continue for each color in the palette]

Be precise, honest, and constructive. Use professional color and fashion terminology while remaining accessible. Focus on practical styling applications and real-world wearability."""
        
        response =  client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                {
                    "parts": [
                        {"text": prompt}
                    ]
                }
                
            ]
        )
        return {"rating": response.text}
    except Exception as e:
        print(f"Error in color coherence rating: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error processing color coherence with AI: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)