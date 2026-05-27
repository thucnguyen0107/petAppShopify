import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { renderToString } from "react-dom/server";
import WidgetUI from "../components/Storefront/WidgetUI";

export const loader = async ({ request }: { request: Request }) => {
  const url = new URL(request.url);
  const origin = url.origin;
  const apiUrl = `${origin}/api/analyze`;

  // Render the component to an HTML string on the server
  // This is a simple approach for MVP. For cleaner hydration, we might want to just serve the JS bundle.
  // But given constraints, we'll return the HTML structure to be injected.
  
  // NOTE: React hydration on the client side inside Shadow DOM is tricky without a dedicated bundle.
  // For this MVP, we will render the initial state (Button) and let the `widget-host` script 
  // handle the interactivity by replacing this static HTML with a Preact/React root or strictly using vanilla JS.
  
  // WAIT: To get full React interactivity (useState), we MUST ship React to the client.
  // Rendering static HTML won't work for the form.
  
  // CHANGING STRATEGY FOR MVP:
  // We will return a Page that contains the Widget.
  // The 'Loader Script' will load this Page in an iframe? 
  // No, user specifically asked for "Shadow DOM".
  
  // Strategy:
  // The 'widget.view' route will serve a standard Remix page manifest for the widget.
  // BUT to make it easy, let's keep `WidgetUI` simple and bundling it is hard.
  
  // Alternative: The `widget-loader.js` script will import React/ReactDOM from CDN 
  // and mount our component. 
  // This avoids build complexity.
  
  return json({ apiUrl });
};

// This route renders a standalone page with the widget.
// The `widget-loader.js` can fetch this page's HTML or we can use it as an iframe source if needed.
// But strictly for Shadow DOM injection, we need the JS.

export default function WidgetView() {
  const { apiUrl } = useLoaderData<typeof loader>();
  return (
    <div id="widget-root">
       {/* content handled by client-side mount in real app, 
           but for now proving we can render the UI */}
       <WidgetUI apiUrl={apiUrl} />
    </div>
  );
}
