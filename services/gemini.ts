import Constants from 'expo-constants';

// For Expo, we should ideally use extra in app.json or a .env file
// For now, we will look for EXPO_PUBLIC_GEMINI_API_KEY
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";

// Indian State & UT Median Property Rates (Per Sq.Ft) - 2026 Realistic Benchmarks
const STATE_BENCHMARKS: Record<string, number> = {
    'west bengal': 5800,
    'telangana': 7400,
    'maharashtra': 12800,
    'karnataka': 7900,
    'tamil nadu': 7200,
    'delhi': 8100,
    'gujarat': 4700,
    'uttar pradesh': 5500,
    'haryana': 8500,
    'punjab': 5000,
    'kerala': 6000,
    'andhra pradesh': 6500,
    'bihar': 4500,
    'rajasthan': 4800,
    'madhya pradesh': 4200,
    'odisha': 4800,
    'assam': 4500,
    'chhattisgarh': 3800,
    'jharkhand': 4000,
    'uttarakhand': 5200,
    'himachal pradesh': 5500,
    'goa': 9500,
    'chandigarh': 10500,
    'puducherry': 6000,
    'jammu & kashmir': 4500,
    'tripura': 3500,
    'meghalaya': 4000,
    'manipur': 3500,
    'nagaland': 3500,
    'arunachal pradesh': 3800,
    'sikkim': 4200,
    'mizoram': 3200,
    'andaman & nicobar': 5500,
    'dadra & nagar haveli': 4200,
    'daman & diu': 4500,
    'lakshadweep': 6000,
    'default': 4500
};

/**
 * HEURISTIC FALLBACK ENGINE (Deterministic)
 * Uses State Benchmark Table for rate estimation.
 * Calculation: (Benchmark Rate × Area) × (1 - Depreciation - LiftPenalty + Premium)
 */
function calculateHeuristicValuation(property: any) {
    const area = property.area_value || 1000;
    const address = (property.address || "").toLowerCase();

    // 1. Detect State and Get Benchmark Rate
    const detectedState = Object.keys(STATE_BENCHMARKS).find(state => address.includes(state)) || 'default';
    const benchmarkRate = STATE_BENCHMARKS[detectedState];

    // 2. Calculate Deductions
    let deductions = 0;

    // Age Depreciation: 1% per year past 5 years (Max 25% depreciation)
    const age = property.property_age || 0;
    if (age > 5) {
        const yearsToPenalty = Math.min(25, age - 5);
        deductions += (yearsToPenalty * 0.01);
    }

    // Lift Penalty: 10% for high floors (3+) without lift
    const floor = parseInt(property.floor_number || property.floor) || 0;
    if (property.property_type === 'Apartment' && floor > 2 && !property.has_lift) {
        deductions += 0.10;
    }

    // 3. Premium Nudge: +3% to keep valuations realistic
    const premium = 0.03;

    // 4. Final Calculation
    const healthFactor = Math.max(0.50, 1 - deductions + premium); // Min 50% to stay realistic
    const recommendedPrice = Math.round((benchmarkRate * area * healthFactor) / 10000) * 10000; // Round to 10k

    return {
        recommendedPrice,
        sqftRate: benchmarkRate,
        insight: `Targeting ₹${benchmarkRate.toLocaleString('en-IN')}/sqft for ${detectedState.charAt(0).toUpperCase() + detectedState.slice(1)} market. Adjusted ${Math.round(deductions * 100)}% for property age and amenities, with a ${Math.round(premium * 100)}% quality consideration.`,
        isHeuristic: true
    };
}

export const geminiService = {
    /**
     * MAIN PRICING FUNCTION
     * - Tries Gemini AI ONCE (fail-fast)
     * - Falls back to Heuristic immediately on failure
     * - AI uses its own memory for rate estimation (no database input)
     */
    generatePricingAdvice: async (property: any) => {
        if (!API_KEY) {
            console.warn("[Gemini] API Key missing. Using Heuristic.");
            return calculateHeuristicValuation(property);
        }

        // --- GEMINI PROMPT: AI USES ITS OWN MEMORY ---
        const promptText = `
        You are a Professional Real Estate Valuation Expert (Ashraye AI).
        
        YOUR TASK:
        Estimate the FAIR MARKET VALUE for this property using YOUR OWN KNOWLEDGE of Indian real estate markets.
        Do NOT rely on any external database. Use your training data to estimate per-sqft rates for this location.
        
        INPUT DATA:
        - Property Name: ${property.property_name}
        - Type: ${property.property_type || 'Apartment'}
        - BHK: ${property.bhk}
        - Location: ${property.address}
        - Area: ${property.area_value} ${property.area_unit}
        - Building Age: ${property.property_age || 0} years
        - Lift Status: ${property.has_lift ? 'Functional Lift' : 'No Lift'}
        - Floor: ${property.floor_number || property.floor || 'Ground'}
        - Total Storeys: ${property.total_stories || 1}
        
        CALCULATION RULES:
        1. ESTIMATE BASE RATE: Look up per-sqft rates for this location from your memory.
        2. BASE VALUE: Base Rate × Area (sqft).
        3. DEPRECIATION: Deduct 1% for each year past 5 years.
        4. LIFT PENALTY: If Floor > 2 and No Lift, deduct 10%.
        5. PREMIUM NUDGE: Add +3% to maintain realistic/premium valuation.
        6. FINAL: Round to nearest ₹10,000.
        
        RESPONSE FORMAT (JSON only, no extra text):
        {
          "recommendedPrice": number, 
          "sqftRate": number,
          "insight": "Targeting ₹X/sqft based on [Location] residential trends. Considering the [Age] year old construction and [amenity status], I've adjusted the valuation by Y%. This positions your property competitively in the current market."
        }
        `;

        // --- FAIL-FAST: TRY ONE MODEL ONLY ---
        const modelName = "gemini-2.0-flash-lite";

        try {
            console.log(`[Gemini] Trying model: ${modelName}`);

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${API_KEY}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: promptText }] }]
                    })
                }
            );

            if (!response.ok) {
                console.warn(`[Gemini] Model failed. Switching to Heuristic.`);
                return calculateHeuristicValuation(property);
            }

            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

            if (!text) {
                console.warn(`[Gemini] Empty response. Switching to Heuristic.`);
                return calculateHeuristicValuation(property);
            }

            // Extract JSON from response
            const start = text.indexOf('{');
            const end = text.lastIndexOf('}');
            if (start === -1 || end === -1) {
                console.warn(`[Gemini] No JSON found. Switching to Heuristic.`);
                return calculateHeuristicValuation(property);
            }

            const cleaned = text.substring(start, end + 1);
            const result = JSON.parse(cleaned);

            // Stability Rounding (to nearest 10,000)
            result.recommendedPrice = Math.round(result.recommendedPrice / 10000) * 10000;
            result.isHeuristic = false;

            // Fallback: If Gemini didn't return sqftRate, calculate it
            const area = property.area_value || 1000;
            if (!result.sqftRate && result.recommendedPrice > 0) {
                result.sqftRate = Math.round(result.recommendedPrice / area);
            }

            console.log(`[Gemini] Success. Recommended: ₹${result.recommendedPrice}, Rate: ₹${result.sqftRate}/sqft`);
            return result;

        } catch (error) {
            console.error(`[Gemini] Error:`, error);
            return calculateHeuristicValuation(property);
        }
    },

    generateListingDescription: async (details: any) => {
        if (!API_KEY) return null;

        const promptText = `
        Write a professional, attractive real estate description (max 100 words).
        
        DETAILS:
        Type: ${details.type}
        BHK: ${details.bhk || 'N/A'}
        Area: ${details.area}
        Location: ${details.location}
        Building Age: ${details.propertyAge || 'New'} years
        Lift: ${details.hasLift ? 'Available' : 'Not Available'}
        Amenities: ${details.amenities?.join(', ') || 'Standard features'}
        
        TONE: Premium, inviting, and professional.
        OUTPUT: Just the raw description text. No quotes.
        `;

        return generateText(promptText);
    },

    validateListingPrice: async (details: any) => {
        if (!API_KEY) return null;

        const promptText = `
        You are a Strict Real Estate Valuation Expert. 
        Determine the FAIR MARKET VALUE for this property first, independently.

        PROPERTY DETAILS:
        Type: ${details.type}
        BHK: ${details.bhk}
        Size: ${details.area}
        Price: ₹${details.price} (User's input)
        Location: ${details.location}
        Building Age: ${details.propertyAge || 0} years
        Lift Status: ${details.hasLift ? 'Functional Lift' : 'No Lift'}
        Furnishing: ${details.furnishing}
        Floor: ${details.floor}
        Storeys: ${details.totalStories || 1}
        Amenities: ${details.amenities?.join(', ') || 'None'}
        
        CRITICAL VALUATION RULES:
        1. DEPRECIATION: Reduce value by ~1% for every year of age past 5 years.
        2. LIFT PENALTY: If 'Floor' > 2nd and 'Lift Status' is 'No Lift', apply a 10% discount.
        3. Independent Estimate: Estimate market rate for this location/type independently first.
        4. Size Calculation: Multiply by Size to get Base Value, then apply Age/Lift adjustments.
        5. Comparison: Compare Final Adjusted Value with User's Price.
        
        RESPONSE JSON:
        {
            "status": "High" | "Low" | "Fair",
            "message": "string"
        }
        `;

        return generateJson(promptText);
    },

    analyzePropertyImage: async (base64Image: string) => {
        if (!API_KEY) return null;

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                { text: "Identify the room type (e.g., Kitchen, Bedroom) and list 3 key features visible. Output JSON: { tag: 'Room Type', features: ['feature1', 'feature2'] }" },
                                { inline_data: { mime_type: "image/jpeg", data: base64Image } }
                            ]
                        }]
                    })
                }
            );

            if (!response.ok) return null;
            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) return null;

            const cleaned = text.replace(/```json|```/g, "").trim();
            return JSON.parse(cleaned);
        } catch (e) {
            console.error("Vision Error", e);
            return null;
        }
    }
};

// Helper for Text Only
async function generateText(prompt: string) {
    const models = ["gemini-2.0-flash-lite", "gemini-flash-latest"];
    for (const m of models) {
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${API_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
            });
            if (res.ok) {
                const data = await res.json();
                return data.candidates?.[0]?.content?.parts?.[0]?.text;
            }
        } catch (e) { }
    }
    return null;
}

// Helper for JSON
async function generateJson(prompt: string) {
    const text = await generateText(prompt);
    if (!text) return null;
    try {
        return JSON.parse(text.replace(/```json|```/g, "").trim());
    } catch (e) { return null; }
}
