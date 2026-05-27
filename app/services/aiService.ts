/**
 * AI Service - Pet Wellness Analysis
 *
 * Modular AI provider interface that supports:
 * - Mock (for development without API calls)
 * - Groq (Llama 3)
 * - Google Gemini
 * - Anthropic Claude
 *
 * Architecture allows switching providers by changing AI_PROVIDER env var.
 * Edge-compatible for Vercel deployment.
 */

// ============================================
// TYPES & INTERFACES
// ============================================

export interface PetData {
  name: string;
  species: string;
  breed?: string;
  weightLbs: number;
  birthDate?: Date;
}

export interface SymptomData {
  symptoms: string[];
  duration?: string;
  severity?: 'mild' | 'moderate' | 'severe';
  additionalNotes?: string;
}

export interface AnalysisRequest {
  pet: PetData;
  symptoms: SymptomData;
  shopDomain: string;
  productCatalog?: ProductInfo[];
}

export interface ProductInfo {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  productType?: string;
}

export interface AnalysisResponse {
  wellnessScore: number; // 0-100
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  summary: string;
  detailedAnalysis: string;
  recommendations: ProductRecommendation[];
  suggestedTags: string[];
  disclaimer: string;
  provider: string;
  modelVersion?: string;
  timestamp: string;
}

export interface ProductRecommendation {
  productId?: string;
  productTitle: string;
  reason: string;
  priority: 'primary' | 'secondary' | 'optional';
}

// ============================================
// AI PROVIDER INTERFACE
// ============================================

interface AIProvider {
  name: string;
  analyze(request: AnalysisRequest): Promise<AnalysisResponse>;
}

// ============================================
// MOCK PROVIDER (Development)
// ============================================

class MockAIProvider implements AIProvider {
  name = 'mock';

  async analyze(request: AnalysisRequest): Promise<AnalysisResponse> {
    // Simulate API latency
    await new Promise((resolve) => setTimeout(resolve, 500));

    const { pet, symptoms } = request;
    const symptomCount = symptoms.symptoms.length;

    // Generate realistic mock response based on symptoms
    const wellnessScore = Math.max(20, 100 - symptomCount * 15 - Math.random() * 10);
    const riskLevel = this.calculateRiskLevel(wellnessScore);

    return {
      wellnessScore: Math.round(wellnessScore),
      riskLevel,
      summary: this.generateSummary(pet, symptoms, riskLevel),
      detailedAnalysis: this.generateDetailedAnalysis(pet, symptoms),
      recommendations: this.generateRecommendations(pet, symptoms),
      suggestedTags: this.generateTags(riskLevel, symptoms),
      disclaimer:
        'This AI analysis is for informational purposes only and should not replace professional veterinary advice. Always consult a licensed veterinarian for health concerns.',
      provider: this.name,
      modelVersion: 'mock-v1.0',
      timestamp: new Date().toISOString(),
    };
  }

  private calculateRiskLevel(
    score: number
  ): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 80) return 'low';
    if (score >= 60) return 'medium';
    if (score >= 40) return 'high';
    return 'critical';
  }

  private generateSummary(
    pet: PetData,
    symptoms: SymptomData,
    riskLevel: string
  ): string {
    const summaries: Record<string, string> = {
      low: `${pet.name} appears to be in good overall health with minor concerns that can be addressed with preventive care.`,
      medium: `${pet.name} shows some symptoms that warrant attention. Consider scheduling a vet visit within the next few weeks.`,
      high: `${pet.name} is showing concerning symptoms. We recommend consulting a veterinarian soon to address these issues.`,
      critical: `${pet.name} requires immediate veterinary attention. The reported symptoms suggest urgent care may be needed.`,
    };
    return summaries[riskLevel] || summaries.medium;
  }

  private generateDetailedAnalysis(
    pet: PetData,
    symptoms: SymptomData
  ): string {
    return JSON.stringify(
      {
        petProfile: {
          species: pet.species,
          breed: pet.breed || 'Unknown',
          weight: `${pet.weightLbs} lbs`,
          ageCategory: pet.birthDate ? 'Adult' : 'Unknown',
        },
        symptomAnalysis: symptoms.symptoms.map((s) => ({
          symptom: s,
          possibleCauses: ['Diet-related', 'Environmental', 'Age-related'],
          severity: symptoms.severity || 'mild',
        })),
        overallAssessment:
          'Based on the reported symptoms, this pet may benefit from dietary adjustments and regular monitoring.',
      },
      null,
      2
    );
  }

  private generateRecommendations(
    pet: PetData,
    symptoms: SymptomData
  ): ProductRecommendation[] {
    const recommendations: ProductRecommendation[] = [
      {
        productTitle: 'Premium Joint Support Supplement',
        reason: `Supports mobility and joint health for ${pet.species}s`,
        priority: 'primary',
      },
      {
        productTitle: 'Digestive Health Formula',
        reason: 'Promotes healthy digestion and nutrient absorption',
        priority: 'secondary',
      },
      {
        productTitle: 'Immune Boost Treats',
        reason: 'Daily immune system support with natural ingredients',
        priority: 'optional',
      },
    ];

    // Add weight-specific recommendation if overweight indicators
    if (
      symptoms.symptoms.some((s) =>
        s.toLowerCase().includes('weight') ||
        s.toLowerCase().includes('lethargy')
      )
    ) {
      recommendations.unshift({
        productTitle: 'Weight Management Food',
        reason: `Specially formulated for ${pet.species}s needing weight control`,
        priority: 'primary',
      });
    }

    return recommendations;
  }

  private generateTags(
    riskLevel: string,
    symptoms: SymptomData
  ): string[] {
    const tags: string[] = [`pet-risk-${riskLevel}`];

    // Add symptom-based tags
    symptoms.symptoms.forEach((symptom) => {
      const lowerSymptom = symptom.toLowerCase();
      if (lowerSymptom.includes('weight') || lowerSymptom.includes('diet')) {
        tags.push('pet-needs-diet');
      }
      if (lowerSymptom.includes('joint') || lowerSymptom.includes('mobility')) {
        tags.push('pet-needs-mobility');
      }
      if (lowerSymptom.includes('skin') || lowerSymptom.includes('coat')) {
        tags.push('pet-needs-grooming');
      }
      if (lowerSymptom.includes('digestive') || lowerSymptom.includes('stomach')) {
        tags.push('pet-needs-digestive');
      }
    });

    return [...new Set(tags)]; // Remove duplicates
  }
}

// ============================================
// GROQ PROVIDER (Llama 3)
// ============================================

class GroqAIProvider implements AIProvider {
  name = 'groq';
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyze(request: AnalysisRequest): Promise<AnalysisResponse> {
    // TODO: Implement Groq API integration
    // For now, fall back to mock
    console.warn('Groq provider not yet implemented, using mock data');
    return new MockAIProvider().analyze(request);
  }
}

// ============================================
// GEMINI PROVIDER
// ============================================

class GeminiAIProvider implements AIProvider {
  name = 'gemini';
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyze(request: AnalysisRequest): Promise<AnalysisResponse> {
    // TODO: Implement Gemini API integration
    // For now, fall back to mock
    console.warn('Gemini provider not yet implemented, using mock data');
    return new MockAIProvider().analyze(request);
  }
}

// ============================================
// CLAUDE PROVIDER
// ============================================

class ClaudeAIProvider implements AIProvider {
  name = 'claude';
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyze(request: AnalysisRequest): Promise<AnalysisResponse> {
    // TODO: Implement Claude API integration
    // For now, fall back to mock
    console.warn('Claude provider not yet implemented, using mock data');
    return new MockAIProvider().analyze(request);
  }
}

// ============================================
// AI SERVICE FACTORY
// ============================================

type ProviderName = 'mock' | 'groq' | 'gemini' | 'claude';

function getAIProvider(): AIProvider {
  const providerName = (process.env.AI_PROVIDER || 'mock') as ProviderName;

  switch (providerName) {
    case 'groq':
      const groqKey = process.env.GROQ_API_KEY;
      if (!groqKey) {
        console.warn('GROQ_API_KEY not set, falling back to mock provider');
        return new MockAIProvider();
      }
      return new GroqAIProvider(groqKey);

    case 'gemini':
      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey) {
        console.warn('GEMINI_API_KEY not set, falling back to mock provider');
        return new MockAIProvider();
      }
      return new GeminiAIProvider(geminiKey);

    case 'claude':
      const claudeKey = process.env.ANTHROPIC_API_KEY;
      if (!claudeKey) {
        console.warn('ANTHROPIC_API_KEY not set, falling back to mock provider');
        return new MockAIProvider();
      }
      return new ClaudeAIProvider(claudeKey);

    case 'mock':
    default:
      return new MockAIProvider();
  }
}

// ============================================
// EXPORTED SERVICE
// ============================================

const aiProvider = getAIProvider();

/**
 * Analyze pet wellness based on symptoms
 */
export async function analyzePetWellness(
  request: AnalysisRequest
): Promise<AnalysisResponse> {
  return aiProvider.analyze(request);
}

/**
 * Get current AI provider name (for logging/tracking)
 */
export function getCurrentProvider(): string {
  return aiProvider.name;
}

/**
 * Check if using mock provider
 */
export function isUsingMockProvider(): boolean {
  return aiProvider.name === 'mock';
}

export default {
  analyzePetWellness,
  getCurrentProvider,
  isUsingMockProvider,
};
