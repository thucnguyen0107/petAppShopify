import React, { useState } from 'react';

// Icons using SVG to avoid dependencies
const ChatBubbleIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

export default function WidgetUI({ apiUrl }: { apiUrl: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<'form' | 'loading' | 'result'>('form');
  const [formData, setFormData] = useState({
    petName: '',
    species: 'Dog',
    breed: '',
    weight: '',
    symptoms: ['', '', '']
  });
  const [result, setResult] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep('loading');

    try {
      // Filter empty symptoms
      const validSymptoms = formData.symptoms.filter(s => s.trim() !== '');
      
      const payload = new FormData();
      payload.append('data', JSON.stringify({
        ...formData,
        symptoms: validSymptoms
      }));

      const response = await fetch(apiUrl, {
        method: 'POST',
        body: payload,
      });

      const data = await response.json();
      if (data.success) {
        setResult(data.analysis);
        setStep('result');
      } else {
        alert('Error: ' + data.error);
        setStep('form');
      }
    } catch (error) {
      console.error(error);
      setStep('form');
      alert('Something went wrong. Please try again.');
    }
  };

  const handleSymptomChange = (index: number, value: string) => {
    const newSymptoms = [...formData.symptoms];
    newSymptoms[index] = value;
    setFormData({ ...formData, symptoms: newSymptoms });
  };

  const resetForm = () => {
    setResult(null);
    setFormData({
      petName: '',
      species: 'Dog',
      breed: '',
      weight: '',
      symptoms: ['', '', '']
    });
    setStep('form');
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-16 h-16 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 transition-all z-50 animate-bounce-subtle"
        aria-label="Open Pet Wellness Guardian"
      >
        <ChatBubbleIcon />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-96 max-w-[calc(100vw-48px)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 font-sans border border-gray-200">
      {/* Header */}
      <div className="bg-blue-600 p-4 text-white flex justify-between items-center">
        <h3 className="font-bold text-lg flex items-center gap-2">
          <ChatBubbleIcon /> AI Pet Guardian
        </h3>
        <button onClick={() => setIsOpen(false)} className="hover:bg-blue-700 p-1 rounded">
          <CloseIcon />
        </button>
      </div>

      {/* Content */}
      <div className="p-6 overflow-y-auto max-h-[60vh]">
        {step === 'form' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pet Name</label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.petName}
                onChange={e => setFormData({ ...formData, petName: e.target.value })}
                placeholder="e.g. Buddy"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Species</label>
                <select
                  className="w-full px-3 py-2 border rounded-lg"
                  value={formData.species}
                  onChange={e => setFormData({ ...formData, species: e.target.value })}
                >
                  <option>Dog</option>
                  <option>Cat</option>
                  <option>Bird</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Weight (lbs)</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border rounded-lg"
                  value={formData.weight}
                  onChange={e => setFormData({ ...formData, weight: e.target.value })}
                  placeholder="0"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Breed</label>
              <input
                type="text"
                className="w-full px-3 py-2 border rounded-lg"
                value={formData.breed}
                onChange={e => setFormData({ ...formData, breed: e.target.value })}
                placeholder="Optional"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Symptoms (up to 3)</label>
              {formData.symptoms.map((symptom, idx) => (
                <input
                  key={idx}
                  type="text"
                  className="w-full px-3 py-2 border rounded-lg mb-2 last:mb-0"
                  value={symptom}
                  onChange={e => handleSymptomChange(idx, e.target.value)}
                  placeholder={`Symptom ${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
            >
              Analyze Wellness
            </button>
          </form>
        )}

        {step === 'loading' && (
          <div className="flex flex-col items-center justify-center py-10 space-y-4">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="text-gray-500 animate-pulse">Analyzing health patterns...</p>
          </div>
        )}

        {step === 'result' && result && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-gray-50 p-4 rounded-xl">
              <div>
                <div className="text-sm text-gray-500">Wellness Score</div>
                <div className={`text-3xl font-bold ${getScoreColor(result.wellnessScore)}`}>
                  {result.wellnessScore}/100
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500">Risk Level</div>
                <div className={`font-semibold px-3 py-1 rounded-full text-sm inline-block ${getRiskBadge(result.riskLevel)}`}>
                  {result.riskLevel.toUpperCase()}
                </div>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-xl text-sm text-blue-800">
              {result.summary}
            </div>

            <div>
              <h4 className="font-semibold mb-2">Recommendations</h4>
              <ul className="space-y-2">
                {result.recommendations.map((rec: any, i: number) => (
                  <li key={i} className="flex gap-3 bg-white border p-3 rounded-lg text-sm">
                    <div className="bg-green-100 text-green-700 w-6 h-6 flex items-center justify-center rounded-full flex-shrink-0 text-xs font-bold">
                      {i + 1}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{rec.productTitle}</div>
                      <div className="text-gray-500 text-xs">{rec.reason}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={resetForm}
              className="w-full mt-4 text-gray-500 hover:text-gray-700 text-sm underline"
            >
              Check another pet
            </button>
          </div>
        )}
      </div>
      
      <div className="p-2 bg-gray-50 text-center text-[10px] text-gray-400 border-t">
        Powered by Pet Wellness AI Guardian
      </div>
    </div>
  );
}

function getScoreColor(score: number) {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  return 'text-red-600';
}

function getRiskBadge(level: string) {
  switch (level) {
    case 'low': return 'bg-green-100 text-green-700';
    case 'medium': return 'bg-yellow-100 text-yellow-700';
    case 'high': return 'bg-orange-100 text-orange-700';
    case 'critical': return 'bg-red-100 text-red-700';
    default: return 'bg-gray-100 text-gray-700';
  }
}
