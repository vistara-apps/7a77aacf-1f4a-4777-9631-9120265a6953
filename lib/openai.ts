import OpenAI from 'openai';
import { AnalysisData, MaterialIdentification, QuoteItem } from '@/types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ImageAnalysisResult {
  analysisData: AnalysisData;
  suggestedItems: QuoteItem[];
  processingTime: number;
}

/**
 * Analyzes an uploaded image to extract dimensions and identify materials
 * Uses OpenAI's vision capabilities to understand construction/renovation contexts
 */
export async function analyzeJobSiteImage(
  imageUrl: string,
  projectContext?: string
): Promise<ImageAnalysisResult> {
  const startTime = Date.now();

  try {
    const prompt = `
You are an expert construction estimator analyzing a job site photo. Please analyze this image and provide:

1. DIMENSIONS: Estimate key measurements (length, width, height, area, perimeter) where visible
2. MATERIALS: Identify materials needed for this job with quantities and confidence levels
3. WORK SCOPE: Suggest specific work items and labor requirements

Context: ${projectContext || 'General construction/renovation project'}

Please respond in this exact JSON format:
{
  "dimensions": {
    "length": number_in_feet,
    "width": number_in_feet, 
    "height": number_in_feet,
    "area": number_in_square_feet,
    "perimeter": number_in_feet
  },
  "materials": [
    {
      "type": "material_name",
      "quantity": estimated_quantity,
      "unit": "unit_of_measurement",
      "confidence": confidence_0_to_1,
      "location": "where_in_image"
    }
  ],
  "confidence": overall_confidence_0_to_1,
  "notes": "additional_observations",
  "suggestedItems": [
    {
      "id": "unique_id",
      "description": "work_item_description",
      "quantity": estimated_quantity,
      "unit": "unit",
      "unitPrice": estimated_price_per_unit,
      "totalPrice": total_estimated_cost,
      "category": "labor|material|equipment|other"
    }
  ]
}

Focus on accuracy and provide realistic estimates based on standard construction practices.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: prompt,
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
                detail: "high"
              },
            },
          ],
        },
      ],
      max_tokens: 2000,
      temperature: 0.1, // Lower temperature for more consistent analysis
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No analysis content received from OpenAI');
    }

    // Parse the JSON response
    let analysisResult;
    try {
      analysisResult = JSON.parse(content);
    } catch (parseError) {
      // If JSON parsing fails, try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisResult = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Failed to parse analysis response as JSON');
      }
    }

    const processingTime = Date.now() - startTime;

    // Validate and structure the response
    const analysisData: AnalysisData = {
      dimensions: analysisResult.dimensions || {},
      materials: analysisResult.materials || [],
      confidence: analysisResult.confidence || 0.5,
      notes: analysisResult.notes || '',
    };

    const suggestedItems: QuoteItem[] = (analysisResult.suggestedItems || []).map((item: any, index: number) => ({
      id: item.id || `item_${index + 1}`,
      description: item.description || 'Unknown item',
      quantity: item.quantity || 1,
      unit: item.unit || 'each',
      unitPrice: item.unitPrice || 0,
      totalPrice: item.totalPrice || (item.quantity * item.unitPrice) || 0,
      category: item.category || 'other',
    }));

    return {
      analysisData,
      suggestedItems,
      processingTime,
    };

  } catch (error) {
    console.error('Error analyzing image:', error);
    
    // Return a fallback response with error information
    return {
      analysisData: {
        dimensions: {},
        materials: [],
        confidence: 0,
        notes: `Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      },
      suggestedItems: [],
      processingTime: Date.now() - startTime,
    };
  }
}

/**
 * Generates additional quote items based on project context and existing items
 */
export async function generateAdditionalQuoteItems(
  existingItems: QuoteItem[],
  projectContext: string,
  analysisData: AnalysisData
): Promise<QuoteItem[]> {
  try {
    const prompt = `
You are a construction estimator. Based on the existing quote items and project analysis, suggest additional items that might be needed.

Existing Items:
${existingItems.map(item => `- ${item.description} (${item.quantity} ${item.unit} @ $${item.unitPrice})`).join('\n')}

Project Context: ${projectContext}

Analysis Data:
- Dimensions: ${JSON.stringify(analysisData.dimensions)}
- Materials: ${analysisData.materials.map(m => m.type).join(', ')}
- Notes: ${analysisData.notes}

Please suggest 3-5 additional items that are commonly needed but might be missing. Respond in JSON format:
{
  "additionalItems": [
    {
      "id": "unique_id",
      "description": "item_description",
      "quantity": estimated_quantity,
      "unit": "unit",
      "unitPrice": estimated_price,
      "totalPrice": total_cost,
      "category": "labor|material|equipment|other"
    }
  ]
}
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 1000,
      temperature: 0.2,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return [];

    const result = JSON.parse(content);
    return result.additionalItems || [];

  } catch (error) {
    console.error('Error generating additional items:', error);
    return [];
  }
}

/**
 * Optimizes quote descriptions for better clarity and professionalism
 */
export async function optimizeQuoteDescriptions(items: QuoteItem[]): Promise<QuoteItem[]> {
  try {
    const prompt = `
Improve these quote item descriptions to be more professional and clear for clients:

${items.map((item, index) => `${index + 1}. ${item.description}`).join('\n')}

Return the improved descriptions in the same order, one per line, without numbering.
Keep them concise but professional.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 800,
      temperature: 0.3,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return items;

    const improvedDescriptions = content.split('\n').filter(line => line.trim());
    
    return items.map((item, index) => ({
      ...item,
      description: improvedDescriptions[index] || item.description,
    }));

  } catch (error) {
    console.error('Error optimizing descriptions:', error);
    return items;
  }
}
