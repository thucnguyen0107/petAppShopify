import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { analyzePetWellness, getCurrentProvider } from "../services/aiService";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  // Mock pet data for testing
  const analysis = await analyzePetWellness({
    pet: {
      name: "Buddy",
      species: "Dog",
      breed: "Golden Retriever",
      weightLbs: 75,
      birthDate: new Date("2020-01-01"),
    },
    symptoms: {
      symptoms: ["Lethargy", "Weight Gain", "Joint Stiffness"],
      duration: "2 weeks",
      severity: "moderate",
    },
    shopDomain: "test-store.myshopify.com",
  });

  return json({
    provider: getCurrentProvider(),
    analysis,
  });
};

export default function DebugAITest() {
  const { provider, analysis } = useLoaderData<typeof loader>();

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", lineHeight: "1.4", padding: "20px" }}>
      <h1>AI Service Verification</h1>
      <p><strong>Provider:</strong> {provider}</p>
      
      <div style={{ background: "#f4f4f4", padding: "15px", borderRadius: "8px", marginTop: "20px" }}>
        <h2>Analysis Result</h2>
        <pre style={{ overflow: "auto" }}>
          {JSON.stringify(analysis, null, 2)}
        </pre>
      </div>
    </div>
  );
}
