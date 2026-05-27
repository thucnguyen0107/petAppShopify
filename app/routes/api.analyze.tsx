import { json, type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { analyzePetWellness } from "../services/aiService";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    // 1. Parse Data
    const formData = await request.formData();
    const rawData = JSON.parse(formData.get("data") as string);
    console.log("Analyze Request:", rawData);

    // Basic validation
    if (!rawData.petName || !rawData.symptoms || rawData.symptoms.length === 0) {
      return json({ error: "Invalid data provided" }, { status: 400 });
    }

    // 2. AI Analysis
    const analysis = await analyzePetWellness({
      pet: {
        name: rawData.petName,
        species: rawData.species || "Dog",
        breed: rawData.breed,
        weightLbs: parseFloat(rawData.weight) || 0,
      },
      symptoms: {
        symptoms: rawData.symptoms,
      },
      shopDomain: "current-shop", 
    });

    // 3. Automation: Customer Tagging (if high risk)
    if (rawData.customerId && (analysis.riskLevel === 'high' || analysis.riskLevel === 'critical')) {
      try {
        // Authenticate as Admin (Offline session preferably, or Online if we have the session)
        // Since this is a public API route hit by the storefront, we don't have an Admin Session context directly.
        // We need an unauthenticated flow or use the stored offline session for the shop.
        // But we don't know the Shop domain easily unless passed or inferred from App Proxy headers.
        
        // App Proxy requests include 'x-shop-domain' header? Not always reliable.
        // But `authenticate.public.appProxy` is the way.
        
        const { admin, session } = await authenticate.public.appProxy(request);

        if (admin && rawData.customerId) {
          const tag = `pet-risk-${analysis.riskLevel}`;
          console.log(`Applying tag ${tag} to customer ${rawData.customerId}`);
          
          const response = await admin.graphql(
            `#graphql
            mutation addTags($id: ID!, $tags: [String!]!) {
              tagsAdd(id: $id, tags: $tags) {
                node {
                  id
                }
                userErrors {
                  field
                  message
                }
              }
            }`,
            {
              variables: {
                id: `gid://shopify/Customer/${rawData.customerId}`,
                tags: [tag, "pet-wellness-tracking"]
              },
            }
          );
          
          const responseJson = await response.json();
          console.log("Tagging result:", JSON.stringify(responseJson));
        }
      } catch (authError) {
        console.error("Automation Error (Tagging skipped):", authError);
        // Continue, don't block the user results
      }
    }

    // 4. Save to Database (Prisma)
    // We need to know the shop ID. Using app proxy auth gives us the session.
    // If not proxy, we can't easily save without shop context.
    try {
        const { session } = await authenticate.public.appProxy(request);
        console.log("App Proxy Session:", session ? "Found" : "Missing", session?.shop);
        
        if (session) {
             // Ensure Shop exists
             try {
                const shop = await db.shop.upsert({
                    where: { shopifyDomain: session.shop },
                    update: {},
                    create: {
                        shopifyDomain: session.shop,
                        // plan: 'free', // Removed: Not in schema
                    }
                });
                console.log("Shop Record:", shop.id);

                if (shop) {
                    // Upsert Pet
                    const pet = await db.pet.create({
                        data: {
                            shopId: shop.id,
                            customerId: rawData.customerId ? rawData.customerId.toString() : null,
                            name: rawData.petName,
                            species: rawData.species || "Dog",
                            breed: rawData.breed,
                            weightLbs: parseFloat(rawData.weight) || 0,
                            healthRecords: {
                                create: {
                                    symptoms: rawData.symptoms,
                                    wellnessScore: analysis.wellnessScore,
                                    riskLevel: analysis.riskLevel,
                                    aiAnalysis: JSON.stringify(analysis),
                                    recommendations: analysis.recommendations.map((r: any) => r.productId || r.productTitle)
                                }
                            }
                        }
                    });
                    console.log("Health Record Saved:", pet.id);
                }
             } catch (upsertError) {
                console.error("DB Upsert Error:", upsertError);
             }
        } else {
             console.error("No session found in App Proxy request");
        }
    } catch (dbError) {
        console.error("DB Save logic failed:", dbError);
    }

    return json({ success: true, analysis });

  } catch (error) {
    console.error("Analysis Error:", error);
    return json({ error: "Failed to analyze wellness" }, { status: 500 });
  }
};
