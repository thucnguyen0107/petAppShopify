import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, isRouteErrorResponse, useRouteError } from "@remix-run/react";
import { authenticate } from "../shopify.server";
import {
  Page,
  Layout,
  Text,
  Card,
  BlockStack,
  IndexTable,
  Badge,
  useIndexResourceState,
} from "@shopify/polaris";
import db from "../db.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const shopifyDomain = session.shop;

  // Find the internal shop record
  // In a real app, we should ensure the shop exists via webhook or create it if missing
  const shop = await db.shop.findUnique({
    where: { shopifyDomain },
  });

  if (!shop) {
    return json({ pets: [] });
  }

  // Fetch recent pets with their latest health record
  const pets = await db.pet.findMany({
    where: { shopId: shop.id },
    include: {
      healthRecords: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return json({
    pets: pets.map((pet) => ({
      id: pet.id,
      name: pet.name,
      species: pet.species,
      breed: pet.breed || "Unknown",
      customerId: pet.customerId,
      latestRecord: pet.healthRecords[0] || null,
      updatedAt: new Date(pet.updatedAt).toLocaleDateString(),
    })),
  });
}

export default function Index() {
  const { pets } = useLoaderData<typeof loader>();

  return (
    <Page title="Pet Wellness Guardian">
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">
                  Analyzed Pets
                </Text>
                
                {pets.length === 0 ? (
                  <div style={{ padding: "20px", textAlign: "center", color: "#6d7175" }}>
                    <Text as="p" variant="bodyMd">No pets analyzed yet. Add the widget to your storefront.</Text>
                  </div>
                ) : (
                  <PetsTable pets={pets} />
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}

function PetsTable({ pets }: { pets: any[] }) {
  const resourceName = {
    singular: "pet",
    plural: "pets",
  };

  const { selectedResources, allResourcesSelected, handleSelectionChange } =
    useIndexResourceState(pets);

  const rowMarkup = pets.map(
    ({ id, name, species, breed, latestRecord, updatedAt }, index) => (
      <IndexTable.Row
        id={id}
        key={id}
        selected={selectedResources.includes(id)}
        position={index}
      >
        <IndexTable.Cell>
          <Text variant="bodyMd" fontWeight="bold" as="span">
            {name}
          </Text>
        </IndexTable.Cell>
        <IndexTable.Cell>{species} ({breed})</IndexTable.Cell>
        <IndexTable.Cell>
          {latestRecord ? (
             <Badge tone={getRiskTone(latestRecord.riskLevel)}>
               {latestRecord.wellnessScore}/100 - {latestRecord.riskLevel.toUpperCase()}
             </Badge>
          ) : <Badge tone="new">No Records</Badge>}
        </IndexTable.Cell>
        <IndexTable.Cell>
          {latestRecord ? latestRecord.symptoms.join(", ") : "-"}
        </IndexTable.Cell>
        <IndexTable.Cell>{updatedAt}</IndexTable.Cell>
      </IndexTable.Row>
    )
  );

  return (
    <IndexTable
      resourceName={resourceName}
      itemCount={pets.length}
      selectedItemsCount={
        allResourcesSelected ? "All" : selectedResources.length
      }
      onSelectionChange={handleSelectionChange}
      headings={[
        { title: "Pet Name" },
        { title: "Species/Breed" },
        { title: "Wellness Status" },
        { title: "Latest Symptoms" },
        { title: "Last Updated" },
      ]}
    >
      {rowMarkup}
    </IndexTable>
  );
}

function getRiskTone(level: string) {
  switch (level) {
    case 'low': return 'success';
    case 'medium': return 'warning';
    case 'high': return 'critical';
    case 'critical': return 'critical';
    default: return undefined;
  }
}

export function ErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error)) {
    return (
        <Page>
            <Layout>
                <Layout.Section>
                    <Card>
                        <Text as="h1" variant="headingMd">Error Loading Dashboard</Text>
                        <p>{error.status} {error.data.message}</p>
                    </Card>
                </Layout.Section>
            </Layout>
        </Page>
    );
  }
  return (
      <Page>
          <Layout>
              <Layout.Section>
                  <Card>
                      <Text as="h1" variant="headingMd">Application Error</Text>
                      <p>Something went wrong loading the dashboard. Please try again.</p>
                  </Card>
              </Layout.Section>
          </Layout>
      </Page>
  );
}
