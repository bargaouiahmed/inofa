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

from pydantic import BaseModel
from typing import Optional
from io import BytesIO

load_dotenv()

app = FastAPI()
API_KEY = os.getenv("API_KEY")
GOOGLE_CLOUD_PROJECT = os.getenv("GOOGLE_CLOUD_PROJECT")  # Add your project ID
GOOGLE_CLOUD_REGION = os.getenv("GOOGLE_CLOUD_REGION", "us-central1")  # Add your region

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

class VirtualTryOnRequest(BaseModel):
    top: Optional[str] = None  # e.g., "red silk blouse", "black blazer"
    bottom: Optional[str] = None  # e.g., "blue jeans", "black pencil skirt"
    shoes: Optional[str] = None  # e.g., "white sneakers", "black heels"
    accessories: Optional[str] = None  # e.g., "gold watch and silver necklace"
    outerwear: Optional[str] = None  # e.g., "navy coat", "leather jacket"
    style_preference: Optional[str] = "photorealistic"  # or "stylized", "artistic"
    background: Optional[str] = "neutral studio background"

@app.post("/gemini/virtual-try-on")
async def virtual_try_on(
    human_image: UploadFile = File(...),
    top_image: Optional[UploadFile] = File(None),
    bottom_image: Optional[UploadFile] = File(None), 
    shoes_image: Optional[UploadFile] = File(None),
    accessories_image: Optional[UploadFile] = File(None),
    outerwear_image: Optional[UploadFile] = File(None),
    style_preference: Optional[str] = Form("photorealistic"),
    background: Optional[str] = Form("neutral studio background")
):
    """
    IMPORTANT NOTE: This is using generative AI which has limitations for virtual try-on.
    For production use, consider specialized virtual try-on APIs like:
    - Zalando's Fashion API
    - Lookbook API  
    - PhotoRoom API
    - RunwayML API
    
    Current implementation may not preserve exact human features due to AI model limitations.
    """
    
    # Add a warning in the response for now
    warning_message = """
    ⚠️  VIRTUAL TRY-ON LIMITATION WARNING ⚠️
    
    The current implementation uses generative AI which may not preserve your exact appearance.
    For better results, we recommend:
    1. Using high-quality, well-lit photos
    2. Simple backgrounds in the original image
    3. Clear, front-facing poses
    
    For production use, consider specialized virtual try-on services.
    """
    
    print(warning_message)
    
    # Read and validate the human image
    image_bytes = await human_image.read()
    
    try:
        # Use Pillow to validate the human image
        pil_image = Image.open(io.BytesIO(image_bytes))
        
        # Check if format is supported
        if pil_image.format not in ["JPEG", "PNG", "WEBP"]:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported image format: {pil_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        
        # Verify it's actually an image
        pil_image.verify()
        
        # Re-open image after verify()
        pil_image = Image.open(io.BytesIO(image_bytes))
        
        # Check image size constraints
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
            detail="Invalid image file. Please upload a valid human image."
        )
    
    # Process and validate clothing item images
    clothing_images = []
    clothing_descriptions = []
    
    # Helper function to process clothing images
    async def process_clothing_image(clothing_file: UploadFile, item_name: str):
        if clothing_file is None:
            return None, None
            
        try:
            clothing_bytes = await clothing_file.read()
            
            # Validate clothing image
            pil_img = Image.open(io.BytesIO(clothing_bytes))
            if pil_img.format not in ["JPEG", "PNG", "WEBP"]:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Unsupported {item_name} image format: {pil_img.format}"
                )
            
            pil_img.verify()
            pil_img = Image.open(io.BytesIO(clothing_bytes))
            
            if pil_img.size[0] > 4096 or pil_img.size[1] > 4096:
                raise HTTPException(
                    status_code=400,
                    detail=f"{item_name} image too large. Maximum size is 4096x4096 pixels."
                )
            
            return pil_img, f"{item_name} from provided image"
            
        except Exception as e:
            if isinstance(e, HTTPException):
                raise e
            raise HTTPException(
                status_code=400,
                detail=f"Invalid {item_name} image file."
            )
    
    # Process each clothing item
    top_img, top_desc = await process_clothing_image(top_image, "top")
    bottom_img, bottom_desc = await process_clothing_image(bottom_image, "bottom")
    shoes_img, shoes_desc = await process_clothing_image(shoes_image, "shoes")
    accessories_img, accessories_desc = await process_clothing_image(accessories_image, "accessories")
    outerwear_img, outerwear_desc = await process_clothing_image(outerwear_image, "outerwear")
    
    # Build list of clothing items and descriptions
    if top_img:
        clothing_images.append(top_img)
        clothing_descriptions.append(f"wearing the {top_desc}")
    if bottom_img:
        clothing_images.append(bottom_img) 
        clothing_descriptions.append(f"wearing the {bottom_desc}")
    if shoes_img:
        clothing_images.append(shoes_img)
        clothing_descriptions.append(f"wearing the {shoes_desc}")
    if outerwear_img:
        clothing_images.append(outerwear_img)
        clothing_descriptions.append(f"wearing the {outerwear_desc}")
    if accessories_img:
        clothing_images.append(accessories_img)
        clothing_descriptions.append(f"accessorized with the {accessories_desc}")
    
    if not clothing_images:
        raise HTTPException(
            status_code=400,
            detail="Please upload at least one clothing item image (top, bottom, shoes, outerwear, or accessories)."
        )
    
    clothing_description = ", ".join(clothing_descriptions)
    
    # Create the prompt for virtual try-on with multiple images
    prompt = f"""VIRTUAL TRY-ON TASK: PRESERVE HUMAN IDENTITY

CRITICAL IDENTITY PRESERVATION RULES:

The PERSON'S FACE must remain 100% IDENTICAL - same facial features, expression, skin tone, age, gender, ethnicity
HAIR must be EXACTLY the same - style, color, length, texture
BODY PROPORTIONS must be preserved - height, build, posture, pose
HANDS, ARMS, LEGS must stay identical - no changes to limbs or positioning
ONLY the CLOTHING should change - nothing else
CLOTHING CHANGES ONLY: Replace the person's clothing with: {clothing_description}

TECHNICAL REQUIREMENTS:

Style: {style_preference}
Background: {background}
Lighting: Match the original lighting conditions
Pose: Maintain the exact same pose and body position
Quality: Professional photo quality
VERIFICATION CHECKLIST: Same person's face and expression □ Same hair style and color
 Same body proportions and pose  Same background  Only clothing items changed Realistic fit and fabric appearance

OUTPUT: Generate a photo-realistic image where ONLY the clothing has changed. The person should be completely recognizable as the exact same individual from the first image. PRESERVE THE FACE AND SKINTONE OF THE ORIGINAL HUMAN IMAGE, MAKE SURE YOU IDENTIFY THE HUMAN IMAGE BEFORE YOU START WORKING SO THAT YOU DON'T APPLY STYLES IN CLOTHES ON THE HUMAN IMAGE"""
    try:
        # Prepare content for Gemini API - human image + clothing images
        contents = [prompt]
        
        # Add human image
        human_pil = Image.open(io.BytesIO(image_bytes))
        print(f"Human image loaded: {human_pil.size}, mode: {human_pil.mode}")
        contents.append(human_pil)
        
        # Add all clothing images
        for i, clothing_img in enumerate(clothing_images):
            print(f"Clothing image {i+1}: {clothing_img.size}, mode: {clothing_img.mode}")
            contents.append(clothing_img)
        
        print(f"Total content items: {len(contents)} (1 prompt + 1 human image + {len(clothing_images)} clothing images)")
        
        # Generate the virtual try-on using Nano Banana (Gemini image generation)
        print("Attempting to generate content with Nano Banana...")
        response = client.models.generate_content(
            model="gemini-2.5-flash-image-preview",  # Use image generation model (Nano Banana)
            contents=contents
        )
        
        # Debug: Print response structure
        print("Response candidates:", len(response.candidates))
        for i, candidate in enumerate(response.candidates):
            print(f"Candidate {i} parts:", len(candidate.content.parts))
            for j, part in enumerate(candidate.content.parts):
                if part.text:
                    print(f"  Part {j}: Text - {part.text[:100]}...")
                elif part.inline_data:
                    print(f"  Part {j}: Inline data - {type(part.inline_data.data)}, size: {len(part.inline_data.data) if hasattr(part.inline_data.data, '__len__') else 'unknown'}")
                    print(f"  Part {j}: Mime type: {getattr(part.inline_data, 'mime_type', 'unknown')}")
        
        # Extract the generated image from response
        for part in response.candidates[0].content.parts:
            if part.inline_data is not None:
                try:
                    # Get raw image data from Gemini response
                    raw_image_data = part.inline_data.data
                    
                    # If data is base64 encoded, decode it first
                    if isinstance(raw_image_data, str):
                        image_bytes = base64.b64decode(raw_image_data)
                    else:
                        image_bytes = raw_image_data
                    
                    # Try to open and validate as image
                    generated_image = Image.open(BytesIO(image_bytes))
                    
                    # Force convert to RGB if needed (for JPEG compatibility)
                    if generated_image.mode in ('RGBA', 'LA', 'P'):
                        generated_image = generated_image.convert('RGB')
                    
                    # Save as high-quality JPEG
                    img_buffer = BytesIO()
                    generated_image.save(img_buffer, format='JPEG', quality=95)
                    img_buffer.seek(0)
                    
                    # Encode to base64 and return as plain text
                    img_base64 = base64.b64encode(img_buffer.getvalue()).decode('utf-8')
                    
                    return Response(
                        content=img_base64,
                        media_type="text/plain"
                    )
                    
                except Exception as img_error:
                    print(f"Image processing error: {img_error}")
                    # Try alternative approach - return raw data as base64
                    try:
                        if isinstance(part.inline_data.data, str):
                            # Data is already base64
                            return Response(
                                content=part.inline_data.data,
                                media_type="text/plain"
                            )
                        else:
                            # Raw bytes, encode to base64
                            img_base64 = base64.b64encode(part.inline_data.data).decode('utf-8')
                            return Response(
                                content=img_base64,
                                media_type="text/plain"
                            )
                    except Exception as fallback_error:
                        print(f"Fallback processing error: {fallback_error}")
                        continue
        
        # If no image found, return error
        raise HTTPException(
            status_code=500,
            detail="No valid image was generated. The AI may have returned text instead of an image."
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating virtual try-on: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)