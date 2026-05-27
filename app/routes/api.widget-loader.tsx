import { type LoaderFunctionArgs } from "@remix-run/node";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const appUrl = url.origin;

  // The Widget Logic (Vanilla JS + Tailwind CSS in Shadow DOM)
  const script = `
(function() {
  // Capture Customer ID from the script tag URL query params
  const currentScriptUrl = new URL(document.currentScript.src);
  const customerId = currentScriptUrl.searchParams.get("customerId");

  const HOST_ID = 'pet-wellness-guardian-host';
  if (document.getElementById(HOST_ID)) return;

  const host = document.createElement('div');
  host.id = HOST_ID;
  host.style.position = 'fixed';
  host.style.bottom = '20px';
  host.style.right = '20px';
  host.style.zIndex = '2147483647'; // Max z-index
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  // Inject Tailwind (CDN for MVP flexibility)
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = 'https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css';
  shadow.appendChild(style);

  // Custom Styles
  const styleTag = document.createElement('style');
  styleTag.textContent = \`
    .chat-bubble { transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); }
    .chat-bubble:hover { transform: scale(1.05); }
    .hidden { display: none !important; }
    .animate-spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  \`;
  shadow.appendChild(styleTag);

  // Container
  const container = document.createElement('div');
  container.className = 'font-sans text-gray-800';
  shadow.appendChild(container);

  // STATE
  let state = {
    isOpen: false,
    step: 'form', // form | loading | result
    result: null
  };

  // ICONS
  const ICON_BUBBLE = \`<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>\`;
  const ICON_CLOSE = \`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>\`;

  // RENDER FUNCTION
  function render() {
    if (!state.isOpen) {
      container.innerHTML = \`
        <button id="toggle-btn" class="chat-bubble w-16 h-16 bg-blue-600 text-white rounded-full shadow-xl flex items-center justify-center cursor-pointer hover:bg-blue-700 focus:outline-none">
          \${ICON_BUBBLE}
        </button>
      \`;
      shadow.getElementById('toggle-btn').onclick = () => { state.isOpen = true; render(); };
      return;
    }

    // OPEN STATE
    let contentHtml = '';

    if (state.step === 'form') {
      contentHtml = \`
        <form id="wellness-form" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Pet Name</label>
            <input type="text" name="petName" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Buddy">
          </div>
          <div class="grid grid-cols-2 gap-3">
             <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Species</label>
                <select name="species" class="w-full px-3 py-2 border rounded-lg">
                  <option>Dog</option><option>Cat</option><option>Bird</option>
                </select>
             </div>
             <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Weight (lbs)</label>
                <input type="number" name="weight" required min="0" step="0.1" class="w-full px-3 py-2 border rounded-lg" placeholder="0">
             </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Breed</label>
            <input type="text" name="breed" class="w-full px-3 py-2 border rounded-lg" placeholder="Optional">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Symptoms (up to 3)</label>
            <input type="text" name="symptom1" class="w-full px-3 py-2 border rounded-lg mb-2" placeholder="Symptom 1">
            <input type="text" name="symptom2" class="w-full px-3 py-2 border rounded-lg mb-2" placeholder="Symptom 2">
            <input type="text" name="symptom3" class="w-full px-3 py-2 border rounded-lg" placeholder="Symptom 3">
          </div>
          <button type="submit" class="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition">Analyze Wellness</button>
        </form>
      \`;
    } else if (state.step === 'loading') {
      contentHtml = \`
        <div class="flex flex-col items-center justify-center py-10 space-y-4">
          <div class="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <p class="text-gray-500">Analyzing health patterns...</p>
        </div>
      \`;
    } else if (state.step === 'result' && state.result) {
      const { wellnessScore, riskLevel, summary, recommendations } = state.result;
      const getScoreColor = (s) => s >= 80 ? 'text-green-600' : s >= 60 ? 'text-yellow-600' : 'text-red-600';
      const getRiskBadge = (l) => {
         const colors = { low: 'bg-green-100 text-green-700', medium: 'bg-yellow-100 text-yellow-700', high: 'bg-orange-100 text-orange-700', critical: 'bg-red-100 text-red-700' };
         return colors[l] || colors.medium;
      };

      contentHtml = \`
        <div class="space-y-4">
          <div class="flex items-center justify-between bg-gray-50 p-4 rounded-xl">
             <div>
               <div class="text-sm text-gray-500">Wellness Score</div>
               <div class="text-3xl font-bold \${getScoreColor(wellnessScore)}">\${wellnessScore}/100</div>
             </div>
             <div class="text-right">
               <div class="text-sm text-gray-500">Risk Level</div>
               <div class="font-semibold px-3 py-1 rounded-full text-sm inline-block \${getRiskBadge(riskLevel)}">\${riskLevel.toUpperCase()}</div>
             </div>
          </div>
          <div class="bg-blue-50 p-4 rounded-xl text-sm text-blue-800">\${summary}</div>
          <div>
            <h4 class="font-semibold mb-2">Recommendations</h4>
            <ul class="space-y-2">
              \${recommendations.map((rec, i) => \`
                <li class="flex gap-3 bg-white border p-3 rounded-lg text-sm">
                   <div class="bg-green-100 text-green-700 w-6 h-6 flex items-center justify-center rounded-full flex-shrink-0 text-xs font-bold">\${i+1}</div>
                   <div><div class="font-medium">\${rec.productTitle || rec}</div><div class="text-gray-500 text-xs">\${rec.reason || 'Recommended action'}</div></div>
                </li>
              \`).join('')}
            </ul>
          </div>
          <button id="reset-btn" class="w-full mt-4 text-gray-500 hover:text-gray-700 text-sm underline">Check another pet</button>
        </div>
      \`;
    }

    container.innerHTML = \`
      <div class="w-96 max-w-[calc(100vw-48px)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200">
        <div class="bg-blue-600 p-4 text-white flex justify-between items-center">
           <h3 class="font-bold text-lg flex items-center gap-2">\${ICON_BUBBLE} AI Pet Guardian</h3>
           <button id="close-btn" class="hover:bg-blue-700 p-1 rounded">\${ICON_CLOSE}</button>
        </div>
        <div class="p-6 overflow-y-auto max-h-[60vh]">
          \${contentHtml}
        </div>
        <div class="p-2 bg-gray-50 text-center text-[10px] text-gray-400 border-t">Powered by Pet Wellness AI Guardian</div>
      </div>
    \`;

    shadow.getElementById('close-btn').addEventListener('click', () => { state.isOpen = false; render(); });
    
    if (state.step === 'form') {
      const form = shadow.getElementById('wellness-form');
      if (form) {
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            state.step = 'loading';
            render();

            const formData = new FormData(e.target);
            const data = {
               petName: formData.get('petName'),
               species: formData.get('species'),
               breed: formData.get('breed'),
               weight: formData.get('weight'),
               symptoms: [formData.get('symptom1'), formData.get('symptom2'), formData.get('symptom3')].filter(Boolean),
               customerId: customerId
            };

            try {
              const apiData = new FormData();
              apiData.append('data', JSON.stringify(data));
              
              const res = await fetch('/apps/pet-wellness/api/analyze', { method: 'POST', body: apiData });
              const json = await res.json();
              
              if (json.success) {
                state.result = json.analysis;
                state.step = 'result';
              } else {
                alert('Error: ' + json.error);
                state.step = 'form';
              }
            } catch(err) {
              console.error(err);
              alert('Analysis failed');
              state.step = 'form';
            }
            render();
          });
      }
    }

    if (state.step === 'result') {
        const resetBtn = shadow.getElementById('reset-btn');
        if(resetBtn) {
            resetBtn.addEventListener('click', () => { 
                state.step = 'form'; 
                state.result = null; 
                render(); 
            });
        }
    }
  }

  // Initial Render
  render();

})();
  `;

  return new Response(script, {
    headers: {
      "Content-Type": "application/javascript",
      "Access-Control-Allow-Origin": "*"
    }
  });
};
