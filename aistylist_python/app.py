from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import Response
from google import genai
from dotenv import load_dotenv
import os
from google.genai import types as genai_types
from PIL import Image
import io
import base64
import requests
import json
import logging

from pydantic import BaseModel
from typing import Optional
from io import BytesIO

load_dotenv()

app = FastAPI()
# API_KEY = os.getenv("API_KEY")
GOOGLE_CLOUD_PROJECT = os.getenv("GOOGLE_CLOUD_PROJECT")  # Add your project ID
GOOGLE_CLOUD_REGION = os.getenv("GOOGLE_CLOUD_REGION", "us-central1")  # Add your region

client = genai.Client()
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
    image_bytes = image.read()
    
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
                    "role":"user",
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
                    "role":"user",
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

class VirtualTryOnRequestForHuman(BaseModel):
    human_byte_string: str  # Base64-encoded human image
    product_byte_string:str
    
    
    
    

@app.post("/gemini/virtual-try-on")
async def virtual_try_on_human_provided(request: VirtualTryOnRequestForHuman):
    from google.genai.types import RecontextImageSource,ProductImage,Image as GenaiImage
    import tempfile
    import os
    try:
        # Decode base64 strings to bytes
        human_image_bytes = base64.b64decode(request.human_byte_string)
        product_image_bytes = base64.b64decode(request.product_byte_string)
        
        # Validate both images using Pillow
        pil_human_image = Image.open(io.BytesIO(human_image_bytes))
        pil_product_image = Image.open(io.BytesIO(product_image_bytes))
        pil_human_image.verify()
        pil_product_image.verify()
        pil_human_image = Image.open(io.BytesIO(human_image_bytes))
        pil_product_image = Image.open(io.BytesIO(product_image_bytes))
        if pil_human_image.format not in ["JPEG", "PNG", "WEBP"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported human image format: {pil_human_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        if pil_product_image.format not in ["JPEG", "PNG", "WEBP"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported product image format: {pil_product_image.format}. Only JPEG, PNG, and WEBP are supported."
            )

        # Save images to temp files
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as human_tmp:
            human_tmp.write(human_image_bytes)
            human_tmp.flush()
            human_image_path = human_tmp.name
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as product_tmp:
            product_tmp.write(product_image_bytes)
            product_tmp.flush()
            product_image_path = product_tmp.name
        try:
            person_image = GenaiImage.from_file(location=human_image_path)
            product_image = ProductImage(product_image=GenaiImage.from_file(location=product_image_path))
            response = client.models.recontext_image(
                model="virtual-try-on-preview-08-04",
                source=RecontextImageSource(
                    person_image=person_image,
                    product_images=[product_image],
                ),
                config={"person_generation": "ALLOW_ALL"}
            )
            response.generated_images[0].image.save("output.png")
            with open("output.png", "rb") as f:
                response_b64 = base64.b64encode(f.read()).decode('utf-8')
                os.remove("output.png")
            return {"try_on_image": response_b64}
        finally:
            os.remove(human_image_path)
            os.remove(product_image_path)
    except Exception as e:
        logging.error(
            f"Error in virtual try-on: {str(e)} | Human image bytes length: {len(request.human_byte_string)} | Product image bytes length: {len(request.product_byte_string)}",
            exc_info=True
        )
        with open("debug_human_image.jpg", "wb") as f:
            f.write(human_image_bytes)
        print(f"Error in virtual try-on: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error processing virtual try-on with AI: {str(e)}"
        )
        
class AiStylist(BaseModel):
    #FINALLY HERE COMES THE LEGEND
    image_b64:str
    occasion:str
    
    
    
@app.post("/gemini/ai-stylist")
async def ai_stylist(request:AiStylist):
    try:
        image_bytes = base64.b64decode(request.image_b64)
        pil_image = Image.open(io.BytesIO(image_bytes))
        pil_image.verify()
        pil_image = Image.open(io.BytesIO(image_bytes))
        if pil_image.format not in ["JPEG", "PNG", "WEBP"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported image format: {pil_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        
        # Optional: Check image size constraints
        if pil_image.size[0] > 4096 or pil_image.size[1] > 4096:
            raise HTTPException(
                status_code=400,
                detail="Image too large. Maximum size is 4096x4096 pixels."
            )
        
        prompt = """You are an expert fashion designer and stylist with deep knowledge of modern fashion trends, styles, coherence and color theory. Re-imagine the person in the uploaded image dressed perfectly for the following occasion: {occasion}.

**STRUCTURE YOUR RESPONSE EXACTLY AS FOLLOWS:**

    **Occasion: {occasion}**
    **Important note: Do not change the person's pose, expression, or background. Only change their outfit to suit the occasion perfectly. if the outfit isn't complete in the given image, don't imagine the rest, just imagine what you see**        

**Outfit Description:**
Provide a detailed description of the outfit you generated:
- Key garment pieces and their characteristics
- Color palette and combinations used
- Style aesthetic (e.g., formal, casual, contemporary, classic)
- Fabric choices and textures

**Why This Works:**
Explain why this outfit is perfectly suited for the occasion:
- Appropriateness for the event/setting
- Color harmony and visual impact
- Style coherence and modern relevance
- Comfort and practicality considerations

**Styling Details:**
Highlight the specific elements that elevate the look:
- Accessories and how they complement the outfit
- Layering techniques or structural elements
- Attention to fit and proportions
- Seasonal appropriateness

**Fashion Principles Applied:**
Explain the design and styling principles used:
- Color theory applications
- Balance and proportion
- Trend integration while maintaining timelessness
- Personal style enhancement

Be precise, professional, and inspirational in your description. Use fashion industry terminology while remaining accessible. Focus on how the outfit empowers the wearer for their specific occasion.""".format(occasion=request.occasion)
        response = client.models.generate_content(
            model="gemini-2.5-flash-image-preview",
            contents=[
                {
                    "role":"user",
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": "image/png",
                                "data": request.image_b64
                            }
                        }
                    ]
                }
            ]
        )
        # Extract image and text from response
        image_parts = []
        text_parts = []

        for part in response.candidates[0].content.parts:
            if hasattr(part, 'inline_data') and part.inline_data:
                image_parts.append(part.inline_data.data)
            elif hasattr(part, 'text') and part.text:
                text_parts.append(part.text)

        # Get the first generated image (should only be one)
        if not image_parts:
            raise HTTPException(
                status_code=500,
                detail="No image was generated in the response"
            )

        generated_image_b64 = base64.b64encode(image_parts[0]).decode('utf-8')

# Combine all text parts into the report
        report = "\n".join(text_parts) if text_parts else "No description provided"

        return {
        "image_b64": generated_image_b64,
        "report": report
        }

    except Exception as e:
        raise HTTPException(
                status_code=500,
                detail=f"Error processing request: {str(e)}"
                )
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)