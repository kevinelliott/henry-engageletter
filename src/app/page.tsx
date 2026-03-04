'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
  SERVICE_TEMPLATES,
  STANDARD_TERMS,
  FEE_BENCHMARKS,
  analyzeLetter,
  generateLetterText,
  type ScopeItem,
  type TermClause,
  type FeeDetails,
  type LetterAnalysis,
} from '@/lib/engine';

type View = 'landing' | 'auth' | 'dashboard';
type Tab = 'create' | 'letters' | 'clients' | 'intelligence';

interface Firm {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  license_number: string;
  state: string;
}

interface Client {
  id: string;
  firm_id: string;
  name: string;
  contact_name: string;
  email: string;
  phone: string;
  address: string;
  entity_type: string;
  fiscal_year_end: string;
}

interface Letter {
  id: string;
  firm_id: string;
  client_id: string;
  service_type: string;
  title: string;
  status: string;
  fee_type: string;
  fee_amount: number;
  fee_details: FeeDetails;
  scope_items: ScopeItem[];
  exclusions: string[];
  terms: TermClause[];
  custom_notes: string;
  strength_score: number;
  strength_grade: string;
  generated_text: string;
  created_at: string;
}

// ============= AUTH GATE =============
function AuthGate({ onAuth }: { onAuth: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      onAuth();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 w-full max-w-md">
        <h2 className="text-2xl font-bold text-white mb-2">
          {isSignUp ? 'Create Account' : 'Sign In'}
        </h2>
        <p className="text-slate-400 mb-6">
          {isSignUp ? 'Start generating professional engagement letters' : 'Welcome back'}
        </p>
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 text-red-400 text-sm">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            required
            minLength={6}
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {loading ? 'Loading...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>
        <p className="text-slate-500 text-sm mt-4 text-center">
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button onClick={() => setIsSignUp(!isSignUp)} className="text-emerald-400 hover:underline">
            {isSignUp ? 'Sign In' : 'Sign Up'}
          </button>
        </p>
      </div>
    </div>
  );
}

// ============= LETTER BUILDER =============
function LetterBuilder({
  firm,
  clients,
  onSave,
  onCancel,
  editLetter,
}: {
  firm: Firm;
  clients: Client[];
  onSave: (letter: Partial<Letter>) => void;
  onCancel: () => void;
  editLetter?: Letter | null;
}) {
  const [step, setStep] = useState(1);
  const [selectedClient, setSelectedClient] = useState(editLetter?.client_id || '');
  const [serviceType, setServiceType] = useState(editLetter?.service_type || '');
  const [title, setTitle] = useState(editLetter?.title || '');
  const [scopeItems, setScopeItems] = useState<ScopeItem[]>(editLetter?.scope_items || []);
  const [exclusions, setExclusions] = useState<string[]>(editLetter?.exclusions || []);
  const [newExclusion, setNewExclusion] = useState('');
  const [terms, setTerms] = useState<TermClause[]>(editLetter?.terms || STANDARD_TERMS);
  const [feeType, setFeeType] = useState<FeeDetails['type']>((editLetter?.fee_type as FeeDetails['type']) || 'fixed');
  const [feeAmount, setFeeAmount] = useState(editLetter?.fee_amount || 0);
  const [hourlyRate, setHourlyRate] = useState(editLetter?.fee_details?.hourly_rate || 0);
  const [estimatedHours, setEstimatedHours] = useState(editLetter?.fee_details?.estimated_hours || 0);
  const [customNotes, setCustomNotes] = useState(editLetter?.custom_notes || '');
  const [analysis, setAnalysis] = useState<LetterAnalysis | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // When service type changes, load template scopes
  useEffect(() => {
    if (serviceType && !editLetter) {
      const template = SERVICE_TEMPLATES[serviceType];
      if (template) {
        setScopeItems(template.scopes.map((s) => ({ description: s, included: true })));
        setTitle(`${template.name} Engagement`);
      }
    }
  }, [serviceType, editLetter]);

  const runAnalysis = useCallback(() => {
    const client = clients.find((c) => c.id === selectedClient);
    const feeDetails: FeeDetails = {
      type: feeType,
      amount: feeAmount,
      hourly_rate: hourlyRate,
      estimated_hours: estimatedHours,
    };
    const result = analyzeLetter(
      serviceType,
      scopeItems,
      terms,
      feeDetails,
      exclusions,
      client?.entity_type || 'individual',
    );
    setAnalysis(result);
  }, [serviceType, scopeItems, terms, feeType, feeAmount, hourlyRate, estimatedHours, exclusions, selectedClient, clients]);

  useEffect(() => {
    if (serviceType && scopeItems.length > 0) {
      runAnalysis();
    }
  }, [serviceType, scopeItems, terms, feeType, feeAmount, exclusions, runAnalysis]);

  const handleSave = () => {
    const client = clients.find((c) => c.id === selectedClient);
    const feeDetails: FeeDetails = {
      type: feeType,
      amount: feeAmount,
      hourly_rate: hourlyRate,
      estimated_hours: estimatedHours,
    };
    const generatedText = generateLetterText(
      firm.name,
      firm.address,
      firm.email,
      firm.license_number,
      client?.name || '',
      client?.contact_name || '',
      client?.address || '',
      serviceType,
      scopeItems,
      exclusions,
      terms,
      feeDetails,
      customNotes,
    );
    onSave({
      client_id: selectedClient || undefined,
      service_type: serviceType,
      title,
      fee_type: feeType,
      fee_amount: feeAmount,
      fee_details: feeDetails,
      scope_items: scopeItems,
      exclusions,
      terms,
      custom_notes: customNotes,
      strength_score: analysis?.strength_score || 0,
      strength_grade: analysis?.strength_grade || 'F',
      generated_text: generatedText,
    });
  };

  const downloadLetter = () => {
    const client = clients.find((c) => c.id === selectedClient);
    const feeDetails: FeeDetails = {
      type: feeType,
      amount: feeAmount,
      hourly_rate: hourlyRate,
      estimated_hours: estimatedHours,
    };
    const text = generateLetterText(
      firm.name,
      firm.address,
      firm.email,
      firm.license_number,
      client?.name || '',
      client?.contact_name || '',
      client?.address || '',
      serviceType,
      scopeItems,
      exclusions,
      terms,
      feeDetails,
      customNotes,
    );
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engagement-letter-${title.replace(/\s+/g, '-').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const benchmark = FEE_BENCHMARKS[serviceType];

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s}
            onClick={() => setStep(s)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              step === s
                ? 'bg-emerald-600 text-white'
                : step > s
                ? 'bg-emerald-600/20 text-emerald-400'
                : 'bg-slate-800 text-slate-500'
            }`}
          >
            {s}. {['Client & Service', 'Scope', 'Fees', 'Terms', 'Review'][s - 1]}
          </button>
        ))}
      </div>

      {/* Step 1: Client & Service */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Client</label>
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="">Select a client (optional)</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name} — {c.contact_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Service Type</label>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(SERVICE_TEMPLATES).map(([key, template]) => (
                <button
                  key={key}
                  onClick={() => setServiceType(key)}
                  className={`p-4 rounded-lg border text-left transition-colors ${
                    serviceType === key
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-700 bg-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="font-medium text-white text-sm">{template.name}</div>
                  <div className="text-xs text-slate-400 mt-1">{template.description}</div>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Engagement Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 2026 Individual Tax Preparation"
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={() => setStep(2)}
              disabled={!serviceType}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              Next: Define Scope →
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Scope */}
      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white mb-1">Scope of Services</h3>
            <p className="text-sm text-slate-400 mb-4">Check the services included in this engagement. Uncheck to exclude.</p>
            <div className="space-y-2">
              {scopeItems.map((item, i) => (
                <label key={i} className="flex items-start gap-3 p-3 rounded-lg bg-slate-800 border border-slate-700 cursor-pointer hover:border-slate-600">
                  <input
                    type="checkbox"
                    checked={item.included}
                    onChange={() => {
                      const updated = [...scopeItems];
                      updated[i] = { ...updated[i], included: !updated[i].included };
                      setScopeItems(updated);
                    }}
                    className="mt-1 accent-emerald-500"
                  />
                  <span className={item.included ? 'text-white' : 'text-slate-500 line-through'}>{item.description}</span>
                </label>
              ))}
            </div>
            <button
              onClick={() => setScopeItems([...scopeItems, { description: '', included: true }])}
              className="mt-3 text-sm text-emerald-400 hover:text-emerald-300"
            >
              + Add custom scope item
            </button>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white mb-1">Explicit Exclusions</h3>
            <p className="text-sm text-slate-400 mb-4">What is NOT included? Being explicit prevents scope creep.</p>
            <div className="space-y-2">
              {exclusions.map((exc, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="flex-1 p-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-300">• {exc}</span>
                  <button
                    onClick={() => setExclusions(exclusions.filter((_, j) => j !== i))}
                    className="text-red-400 hover:text-red-300 px-2"
                  >
                    ×
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newExclusion}
                  onChange={(e) => setNewExclusion(e.target.value)}
                  placeholder="e.g., Audit services, legal advice, investment advisory"
                  className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newExclusion.trim()) {
                      setExclusions([...exclusions, newExclusion.trim()]);
                      setNewExclusion('');
                    }
                  }}
                />
                <button
                  onClick={() => {
                    if (newExclusion.trim()) {
                      setExclusions([...exclusions, newExclusion.trim()]);
                      setNewExclusion('');
                    }
                  }}
                  className="px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between">
            <button onClick={() => setStep(1)} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium">
              ← Back
            </button>
            <button onClick={() => setStep(3)} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
              Next: Set Fees →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Fees */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white mb-1">Fee Structure</h3>
            <div className="grid grid-cols-4 gap-3 mb-4">
              {(['fixed', 'hourly', 'retainer', 'value_based'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setFeeType(type)}
                  className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                    feeType === type
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                      : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {type === 'value_based' ? 'Value-Based' : type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                {feeType === 'hourly' ? 'Hourly Rate ($)' : feeType === 'retainer' ? 'Monthly Retainer ($)' : 'Fee Amount ($)'}
              </label>
              <input
                type="number"
                value={feeType === 'hourly' ? hourlyRate : feeAmount}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  if (feeType === 'hourly') {
                    setHourlyRate(val);
                    setFeeAmount(val * estimatedHours);
                  } else {
                    setFeeAmount(val);
                  }
                }}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            {feeType === 'hourly' && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Estimated Hours</label>
                <input
                  type="number"
                  value={estimatedHours}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setEstimatedHours(val);
                    setFeeAmount(hourlyRate * val);
                  }}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          {/* Fee Benchmark */}
          {benchmark && (
            <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
              <h4 className="text-sm font-medium text-slate-300 mb-2">📊 Market Fee Benchmark</h4>
              <div className="flex items-center gap-2 mb-2">
                <div className="flex-1 h-2 bg-slate-700 rounded-full relative">
                  <div
                    className="absolute h-2 bg-emerald-500/30 rounded-full"
                    style={{
                      left: `${Math.max(0, ((benchmark.low) / benchmark.high) * 100)}%`,
                      width: `${100 - ((benchmark.low) / benchmark.high) * 100}%`,
                    }}
                  />
                  {(feeType === 'hourly' ? hourlyRate * estimatedHours : feeAmount) > 0 && (
                    <div
                      className="absolute w-3 h-3 bg-emerald-500 rounded-full -top-0.5"
                      style={{
                        left: `${Math.min(100, Math.max(0, ((feeType === 'hourly' ? hourlyRate * estimatedHours : feeAmount) / benchmark.high) * 100))}%`,
                      }}
                    />
                  )}
                </div>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>${benchmark.low.toLocaleString()}</span>
                <span>Median: ${benchmark.median.toLocaleString()}</span>
                <span>${benchmark.high.toLocaleString()}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">{benchmark.unit}</div>
            </div>
          )}

          <div className="flex justify-between">
            <button onClick={() => setStep(2)} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium">
              ← Back
            </button>
            <button onClick={() => setStep(4)} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
              Next: Terms & Conditions →
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Terms */}
      {step === 4 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white mb-1">Terms & Conditions</h3>
            <p className="text-sm text-slate-400 mb-4">Toggle the protective clauses for this engagement letter.</p>
            {['Scope Protection', 'Fees & Payment', 'Liability Protection', 'Dispute Resolution', 'Engagement Terms', 'Privacy & Compliance'].map((category) => (
              <div key={category} className="mb-6">
                <h4 className="text-sm font-semibold text-emerald-400 mb-2 uppercase tracking-wide">{category}</h4>
                <div className="space-y-2">
                  {terms.filter((t) => t.category === category).map((term) => (
                    <div key={term.id} className={`p-4 rounded-lg border transition-colors ${
                      term.included
                        ? 'bg-slate-800 border-slate-700'
                        : 'bg-slate-900 border-slate-800 opacity-60'
                    }`}>
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={term.included}
                          onChange={() => {
                            setTerms(terms.map((t) =>
                              t.id === term.id ? { ...t, included: !t.included } : t
                            ));
                          }}
                          className="mt-1 accent-emerald-500"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-white text-sm">{term.name}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${
                              term.risk_level === 'critical' ? 'bg-red-500/20 text-red-400' :
                              term.risk_level === 'high' ? 'bg-orange-500/20 text-orange-400' :
                              term.risk_level === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-slate-600/20 text-slate-400'
                            }`}>
                              {term.risk_level}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mb-1">{term.explanation}</p>
                          <p className="text-xs text-slate-500 italic">{term.text.substring(0, 120)}...</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Custom Notes</label>
            <textarea
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Any additional notes or special terms for this engagement..."
              rows={3}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-between">
            <button onClick={() => setStep(3)} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium">
              ← Back
            </button>
            <button onClick={() => setStep(5)} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
              Next: Review & Score →
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Review & Intelligence */}
      {step === 5 && analysis && (
        <div className="space-y-6">
          {/* Strength Score */}
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Letter Strength Score</h3>
              <div className={`text-5xl font-black ${
                analysis.strength_grade === 'A' ? 'text-emerald-400' :
                analysis.strength_grade === 'B' ? 'text-blue-400' :
                analysis.strength_grade === 'C' ? 'text-yellow-400' :
                analysis.strength_grade === 'D' ? 'text-orange-400' :
                'text-red-400'
              }`}>
                {analysis.strength_grade}
              </div>
            </div>

            <div className="w-full h-4 bg-slate-700 rounded-full mb-2">
              <div
                className={`h-4 rounded-full transition-all ${
                  analysis.strength_score >= 80 ? 'bg-emerald-500' :
                  analysis.strength_score >= 60 ? 'bg-yellow-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${analysis.strength_score}%` }}
              />
            </div>
            <div className="text-sm text-slate-400">{analysis.strength_score}/100 points</div>

            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="bg-slate-900 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-white">{analysis.scope_coverage}%</div>
                <div className="text-xs text-slate-400">Scope Coverage</div>
              </div>
              <div className="bg-slate-900 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-white">{analysis.terms_coverage}%</div>
                <div className="text-xs text-slate-400">Terms Coverage</div>
              </div>
              <div className="bg-slate-900 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-red-400">${analysis.liability_exposure.toLocaleString()}</div>
                <div className="text-xs text-slate-400">Liability Exposure</div>
              </div>
            </div>
          </div>

          {/* Fee Assessment */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <h4 className="text-sm font-semibold text-slate-300 mb-2">💰 Fee Assessment</h4>
            <p className="text-sm text-slate-400">{analysis.fee_assessment}</p>
          </div>

          {/* Risk Flags */}
          {analysis.risk_flags.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-slate-300 mb-3">⚠️ Risk Flags ({analysis.risk_flags.length})</h4>
              <div className="space-y-2">
                {analysis.risk_flags.map((flag, i) => (
                  <div key={i} className={`flex items-start gap-3 p-3 rounded-lg ${
                    flag.severity === 'critical' ? 'bg-red-500/10 border border-red-500/30' :
                    flag.severity === 'high' ? 'bg-orange-500/10 border border-orange-500/30' :
                    flag.severity === 'medium' ? 'bg-yellow-500/10 border border-yellow-500/30' :
                    'bg-slate-700'
                  }`}>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase shrink-0 mt-0.5 ${
                      flag.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                      flag.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
                      flag.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-slate-600/20 text-slate-400'
                    }`}>
                      {flag.severity}
                    </span>
                    <span className="text-sm text-slate-300">{flag.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {analysis.recommendations.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-slate-300 mb-3">💡 Recommendations</h4>
              <div className="space-y-2">
                {analysis.recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-slate-400">
                    <span className="text-emerald-400 shrink-0">→</span>
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing Critical */}
          {analysis.missing_critical.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-red-400 mb-2">🚨 Missing Critical Clauses</h4>
              <ul className="space-y-1">
                {analysis.missing_critical.map((clause, i) => (
                  <li key={i} className="text-sm text-red-300">• {clause}</li>
                ))}
              </ul>
              <button
                onClick={() => setStep(4)}
                className="mt-3 text-sm text-red-400 hover:text-red-300 underline"
              >
                Go back and add these clauses →
              </button>
            </div>
          )}

          {/* Preview */}
          {showPreview && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-slate-300 mb-3">📄 Letter Preview</h4>
              <pre className="text-xs text-slate-400 whitespace-pre-wrap font-mono bg-slate-900 p-4 rounded-lg max-h-96 overflow-y-auto">
                {generateLetterText(
                  firm.name, firm.address, firm.email, firm.license_number,
                  clients.find((c) => c.id === selectedClient)?.name || '[Client Name]',
                  clients.find((c) => c.id === selectedClient)?.contact_name || '[Contact Name]',
                  clients.find((c) => c.id === selectedClient)?.address || '',
                  serviceType, scopeItems, exclusions, terms,
                  { type: feeType, amount: feeAmount, hourly_rate: hourlyRate, estimated_hours: estimatedHours },
                  customNotes,
                )}
              </pre>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setStep(4)} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium">
              ← Back
            </button>
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium"
            >
              {showPreview ? 'Hide Preview' : '👁 Preview Letter'}
            </button>
            <button onClick={downloadLetter} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
              📥 Download Letter
            </button>
            <button onClick={handleSave} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
              ✅ Save Letter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============= DASHBOARD =============
function Dashboard() {
  const [tab, setTab] = useState<Tab>('create');
  const [firm, setFirm] = useState<Firm | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [letters, setLetters] = useState<Letter[]>([]);
  const [showFirmSetup, setShowFirmSetup] = useState(false);
  const [showClientForm, setShowClientForm] = useState(false);
  const [editLetter, setEditLetter] = useState<Letter | null>(null);

  // Firm setup form
  const [firmName, setFirmName] = useState('');
  const [firmAddress, setFirmAddress] = useState('');
  const [firmPhone, setFirmPhone] = useState('');
  const [firmEmail, setFirmEmail] = useState('');
  const [firmLicense, setFirmLicense] = useState('');
  const [firmState, setFirmState] = useState('');

  // Client form
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientEntity, setClientEntity] = useState('individual');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: firms } = await supabase.from('firms').select('*').eq('user_id', user.id);
    if (firms && firms.length > 0) {
      setFirm(firms[0]);
      const firmId = firms[0].id;

      const { data: clientsData } = await supabase.from('clients').select('*').eq('firm_id', firmId).order('created_at', { ascending: false });
      if (clientsData) setClients(clientsData);

      const { data: lettersData } = await supabase.from('letters').select('*').eq('firm_id', firmId).order('created_at', { ascending: false });
      if (lettersData) setLetters(lettersData as Letter[]);
    } else {
      setShowFirmSetup(true);
    }
  };

  const saveFirm = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase.from('firms').insert({
      user_id: user.id,
      name: firmName,
      address: firmAddress,
      phone: firmPhone,
      email: firmEmail,
      license_number: firmLicense,
      state: firmState,
    }).select().single();

    if (!error && data) {
      setFirm(data);
      setShowFirmSetup(false);
    }
  };

  const saveClient = async () => {
    if (!firm) return;
    const { data, error } = await supabase.from('clients').insert({
      firm_id: firm.id,
      name: clientName,
      contact_name: clientContact,
      email: clientEmail,
      phone: clientPhone,
      address: clientAddress,
      entity_type: clientEntity,
    }).select().single();

    if (!error && data) {
      setClients([data, ...clients]);
      setShowClientForm(false);
      setClientName('');
      setClientContact('');
      setClientEmail('');
      setClientPhone('');
      setClientAddress('');
      setClientEntity('individual');
    }
  };

  const saveLetter = async (letterData: Partial<Letter>) => {
    if (!firm) return;
    const payload = { ...letterData, firm_id: firm.id };

    if (editLetter) {
      const { error } = await supabase.from('letters').update(payload).eq('id', editLetter.id);
      if (!error) {
        setLetters(letters.map((l) => l.id === editLetter.id ? { ...l, ...payload } as Letter : l));
        setEditLetter(null);
        setTab('letters');
      }
    } else {
      const { data, error } = await supabase.from('letters').insert(payload).select().single();
      if (!error && data) {
        setLetters([data as Letter, ...letters]);
        setTab('letters');
      }
    }
  };

  const deleteLetter = async (id: string) => {
    await supabase.from('letters').delete().eq('id', id);
    setLetters(letters.filter((l) => l.id !== id));
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  // Firm setup
  if (showFirmSetup) {
    return (
      <div className="min-h-screen bg-slate-950 p-6">
        <div className="max-w-xl mx-auto">
          <h2 className="text-2xl font-bold text-white mb-2">Set Up Your Firm</h2>
          <p className="text-slate-400 mb-6">This information will appear on your engagement letters.</p>
          <div className="space-y-4">
            <input type="text" placeholder="Firm Name *" value={firmName} onChange={(e) => setFirmName(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
            <input type="text" placeholder="Address" value={firmAddress} onChange={(e) => setFirmAddress(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
            <div className="grid grid-cols-2 gap-4">
              <input type="text" placeholder="Phone" value={firmPhone} onChange={(e) => setFirmPhone(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
              <input type="email" placeholder="Email" value={firmEmail} onChange={(e) => setFirmEmail(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input type="text" placeholder="License Number" value={firmLicense} onChange={(e) => setFirmLicense(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
              <input type="text" placeholder="State" value={firmState} onChange={(e) => setFirmState(e.target.value)}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
            </div>
            <button onClick={saveFirm} disabled={!firmName}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50">
              Save & Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!firm) return null;

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">📋 EngageLetter</h1>
            <p className="text-sm text-slate-400">{firm.name}</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-500">{letters.length} letters</span>
            <button onClick={signOut} className="text-sm text-slate-400 hover:text-white">Sign Out</button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-slate-900/50 border-b border-slate-800 px-6">
        <div className="max-w-6xl mx-auto flex gap-1">
          {(['create', 'letters', 'clients', 'intelligence'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setEditLetter(null); }}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === t
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {t === 'create' ? '✏️ Create Letter' :
               t === 'letters' ? '📄 My Letters' :
               t === 'clients' ? '👥 Clients' :
               '📊 Intelligence'}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto p-6">
        {/* Create Letter */}
        {tab === 'create' && (
          <LetterBuilder
            firm={firm}
            clients={clients}
            onSave={saveLetter}
            onCancel={() => setTab('letters')}
            editLetter={editLetter}
          />
        )}

        {/* My Letters */}
        {tab === 'letters' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">My Engagement Letters</h2>
              <button onClick={() => { setEditLetter(null); setTab('create'); }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium">
                + New Letter
              </button>
            </div>
            {letters.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg">No engagement letters yet</p>
                <p className="text-sm mt-1">Create your first letter to get started</p>
              </div>
            ) : (
              letters.map((letter) => (
                <div key={letter.id} className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-white">{letter.title}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-sm text-slate-400">
                          {SERVICE_TEMPLATES[letter.service_type]?.name || letter.service_type}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          letter.status === 'signed' ? 'bg-emerald-500/20 text-emerald-400' :
                          letter.status === 'sent' ? 'bg-blue-500/20 text-blue-400' :
                          letter.status === 'expired' ? 'bg-red-500/20 text-red-400' :
                          'bg-slate-600/20 text-slate-400'
                        }`}>
                          {letter.status}
                        </span>
                        {letter.fee_amount > 0 && (
                          <span className="text-sm text-slate-500">
                            ${letter.fee_amount.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Created {new Date(letter.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {letter.strength_grade && (
                        <div className={`text-2xl font-black ${
                          letter.strength_grade === 'A' ? 'text-emerald-400' :
                          letter.strength_grade === 'B' ? 'text-blue-400' :
                          letter.strength_grade === 'C' ? 'text-yellow-400' :
                          letter.strength_grade === 'D' ? 'text-orange-400' :
                          'text-red-400'
                        }`}>
                          {letter.strength_grade}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            if (letter.generated_text) {
                              const blob = new Blob([letter.generated_text], { type: 'text/plain' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `${letter.title.replace(/\s+/g, '-').toLowerCase()}.txt`;
                              a.click();
                            }
                          }}
                          className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm"
                        >
                          📥
                        </button>
                        <button
                          onClick={() => { setEditLetter(letter); setTab('create'); }}
                          className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => deleteLetter(letter.id)}
                          className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-sm"
                        >
                          🗑
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Clients */}
        {tab === 'clients' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Clients</h2>
              <button onClick={() => setShowClientForm(!showClientForm)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium">
                + Add Client
              </button>
            </div>

            {showClientForm && (
              <div className="bg-slate-800 border border-emerald-500/30 rounded-xl p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <input type="text" placeholder="Company/Client Name *" value={clientName} onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
                  <input type="text" placeholder="Contact Person" value={clientContact} onChange={(e) => setClientContact(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input type="email" placeholder="Email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
                  <input type="text" placeholder="Phone" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
                </div>
                <input type="text" placeholder="Address" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
                <div>
                  <label className="block text-sm text-slate-400 mb-2">Entity Type</label>
                  <select value={clientEntity} onChange={(e) => setClientEntity(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500">
                    <option value="individual">Individual</option>
                    <option value="llc">LLC</option>
                    <option value="s-corp">S-Corp</option>
                    <option value="c-corp">C-Corp</option>
                    <option value="partnership">Partnership</option>
                    <option value="nonprofit">Nonprofit</option>
                    <option value="trust">Trust</option>
                  </select>
                </div>
                <div className="flex gap-3">
                  <button onClick={saveClient} disabled={!clientName}
                    className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                    Save Client
                  </button>
                  <button onClick={() => setShowClientForm(false)}
                    className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {clients.length === 0 && !showClientForm ? (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg">No clients yet</p>
                <p className="text-sm mt-1">Add clients to quickly populate engagement letters</p>
              </div>
            ) : (
              clients.map((client) => (
                <div key={client.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-white">{client.name}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        {client.contact_name && <span className="text-sm text-slate-400">{client.contact_name}</span>}
                        <span className="text-xs text-slate-500 bg-slate-700 px-2 py-0.5 rounded">{client.entity_type}</span>
                        {client.email && <span className="text-xs text-slate-500">{client.email}</span>}
                      </div>
                    </div>
                    <div className="text-sm text-slate-500">
                      {letters.filter((l) => l.client_id === client.id).length} letters
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Intelligence */}
        {tab === 'intelligence' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-white">📊 Portfolio Intelligence</h2>

            {letters.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <p className="text-lg">Create engagement letters to see portfolio intelligence</p>
              </div>
            ) : (
              <>
                {/* Summary Stats */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-white">{letters.length}</div>
                    <div className="text-sm text-slate-400">Total Letters</div>
                  </div>
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-emerald-400">
                      ${letters.reduce((sum, l) => sum + (l.fee_amount || 0), 0).toLocaleString()}
                    </div>
                    <div className="text-sm text-slate-400">Total Fees</div>
                  </div>
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-white">
                      {letters.length > 0
                        ? Math.round(letters.reduce((sum, l) => sum + (l.strength_score || 0), 0) / letters.length)
                        : 0}
                    </div>
                    <div className="text-sm text-slate-400">Avg Strength</div>
                  </div>
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-white">
                      {letters.filter((l) => l.status === 'signed').length}
                    </div>
                    <div className="text-sm text-slate-400">Signed</div>
                  </div>
                </div>

                {/* Grade Distribution */}
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                  <h3 className="font-semibold text-white mb-4">Letter Grade Distribution</h3>
                  <div className="flex items-end gap-4 h-32">
                    {['A', 'B', 'C', 'D', 'F'].map((grade) => {
                      const count = letters.filter((l) => l.strength_grade === grade).length;
                      const height = letters.length > 0 ? (count / letters.length) * 100 : 0;
                      return (
                        <div key={grade} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-xs text-slate-400">{count}</span>
                          <div
                            className={`w-full rounded-t-lg ${
                              grade === 'A' ? 'bg-emerald-500' :
                              grade === 'B' ? 'bg-blue-500' :
                              grade === 'C' ? 'bg-yellow-500' :
                              grade === 'D' ? 'bg-orange-500' :
                              'bg-red-500'
                            }`}
                            style={{ height: `${Math.max(height, 4)}%` }}
                          />
                          <span className="text-sm font-semibold text-slate-300">{grade}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Service Mix */}
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                  <h3 className="font-semibold text-white mb-4">Service Mix</h3>
                  <div className="space-y-2">
                    {Object.entries(
                      letters.reduce((acc, l) => {
                        const name = SERVICE_TEMPLATES[l.service_type]?.name || l.service_type;
                        acc[name] = (acc[name] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)
                    ).sort((a, b) => b[1] - a[1]).map(([name, count]) => (
                      <div key={name} className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm text-slate-300">{name}</span>
                            <span className="text-sm text-slate-500">{count} ({Math.round((count / letters.length) * 100)}%)</span>
                          </div>
                          <div className="h-2 bg-slate-700 rounded-full">
                            <div className="h-2 bg-emerald-500 rounded-full" style={{ width: `${(count / letters.length) * 100}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fee Analysis */}
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                  <h3 className="font-semibold text-white mb-4">Fee Analysis</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-slate-900 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-white">
                        ${letters.length > 0
                          ? Math.round(letters.reduce((s, l) => s + (l.fee_amount || 0), 0) / letters.length).toLocaleString()
                          : 0}
                      </div>
                      <div className="text-xs text-slate-400">Avg Fee</div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-emerald-400">
                        ${Math.max(...letters.map((l) => l.fee_amount || 0)).toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-400">Highest Fee</div>
                    </div>
                    <div className="bg-slate-900 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-yellow-400">
                        ${Math.min(...letters.filter((l) => l.fee_amount > 0).map((l) => l.fee_amount)).toLocaleString() || '0'}
                      </div>
                      <div className="text-xs text-slate-400">Lowest Fee</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============= LANDING PAGE =============
function LandingPage({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="min-h-screen bg-slate-950">
      {/* Hero */}
      <div className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-block px-4 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-emerald-400 text-sm font-medium mb-6">
          For Accountants & Bookkeepers
        </div>
        <h1 className="text-5xl md:text-6xl font-black text-white mb-6 leading-tight">
          Engagement Letters That<br />
          <span className="text-emerald-400">Actually Protect You</span>
        </h1>
        <p className="text-xl text-slate-400 mb-8 max-w-2xl mx-auto">
          Generate professional engagement letters with scope protection intelligence. 
          Know your liability exposure before you send. <strong className="text-white">$19/mo</strong>, not $5,000 in legal fees.
        </p>
        <div className="flex items-center justify-center gap-4 mb-12">
          <button
            onClick={onGetStarted}
            className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-lg font-semibold transition-colors"
          >
            Start Free — Generate Your First Letter
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
          <div>
            <div className="text-3xl font-black text-white">1.4M+</div>
            <div className="text-sm text-slate-400">US Accountants</div>
          </div>
          <div>
            <div className="text-3xl font-black text-red-400">$10K–$50K</div>
            <div className="text-sm text-slate-400">Avg Scope Dispute Cost</div>
          </div>
          <div>
            <div className="text-3xl font-black text-emerald-400">16</div>
            <div className="text-sm text-slate-400">Protective Clauses</div>
          </div>
        </div>
      </div>

      {/* Problem */}
      <div className="bg-slate-900 border-y border-slate-800 py-16">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-white text-center mb-8">The Problem With Word Doc Templates</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-slate-800 rounded-xl p-6">
              <div className="text-3xl mb-3">⚠️</div>
              <h3 className="font-semibold text-white mb-2">Missing Clauses</h3>
              <p className="text-sm text-slate-400">Your Word template hasn&apos;t been updated since 2019. Missing a limitation of liability clause could cost you 5-10x your fee in a dispute.</p>
            </div>
            <div className="bg-slate-800 rounded-xl p-6">
              <div className="text-3xl mb-3">🔍</div>
              <h3 className="font-semibold text-white mb-2">Vague Scope</h3>
              <p className="text-sm text-slate-400">&ldquo;Tax preparation services&rdquo; doesn&apos;t cut it. Without specific scope boundaries, clients assume everything is included — then dispute your bill.</p>
            </div>
            <div className="bg-slate-800 rounded-xl p-6">
              <div className="text-3xl mb-3">💸</div>
              <h3 className="font-semibold text-white mb-2">Underpriced Fees</h3>
              <p className="text-sm text-slate-400">No benchmark data means you&apos;re guessing. 40% of small firms charge below the low end of market rates for their service area.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Intelligence */}
      <div className="py-16">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-white text-center mb-4">6 Intelligence Layers</h2>
          <p className="text-slate-400 text-center mb-10">Every letter is scored and analyzed before you send it.</p>
          <div className="grid md:grid-cols-2 gap-5">
            {[
              { icon: '🛡️', title: 'Letter Strength Score (A–F)', desc: 'Overall grade based on scope coverage, protective clauses, fee clarity, and exclusions. Know if your letter protects you.' },
              { icon: '📏', title: 'Scope Boundary Analysis', desc: 'Detects vague or missing scope items. Pre-loaded templates for 8 service types ensure nothing gets forgotten.' },
              { icon: '⚖️', title: 'Missing Clause Detection', desc: '16 standard protective clauses rated by risk level. Critical clauses flagged when missing — limitation of liability, indemnification, scope limitation.' },
              { icon: '💰', title: 'Fee Market Benchmarking', desc: 'Compare your fees against market data (low/median/high). Visual benchmark bar shows where you stand. Flags underpricing.' },
              { icon: '🚨', title: 'Liability Exposure Calculator', desc: 'Estimates your maximum exposure based on which protective clauses you include vs. skip. Missing a liability cap? See the 5x multiplier.' },
              { icon: '📋', title: 'Professional Letter Generation', desc: 'Generates a formatted, downloadable engagement letter with all scope, terms, fees, and signature blocks ready to send.' },
            ].map((item, i) => (
              <div key={i} className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <div className="text-2xl mb-2">{item.icon}</div>
                <h3 className="font-semibold text-white mb-1">{item.title}</h3>
                <p className="text-sm text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Competitor Comparison */}
      <div className="bg-slate-900 border-y border-slate-800 py-16">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-white text-center mb-8">vs. The Alternatives</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-3 px-4 text-slate-400 font-medium">Feature</th>
                  <th className="text-center py-3 px-4 text-emerald-400 font-medium">EngageLetter</th>
                  <th className="text-center py-3 px-4 text-slate-400 font-medium">Ignition</th>
                  <th className="text-center py-3 px-4 text-slate-400 font-medium">Lawyer</th>
                  <th className="text-center py-3 px-4 text-slate-400 font-medium">Word Template</th>
                </tr>
              </thead>
              <tbody className="text-slate-300">
                <tr className="border-b border-slate-800">
                  <td className="py-3 px-4">Price</td>
                  <td className="text-center py-3 px-4 text-emerald-400 font-semibold">$19/mo</td>
                  <td className="text-center py-3 px-4">$79-199/mo</td>
                  <td className="text-center py-3 px-4">$2,000-5,000</td>
                  <td className="text-center py-3 px-4">Free</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="py-3 px-4">Scope Protection Scoring</td>
                  <td className="text-center py-3 px-4 text-emerald-400">✅</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                  <td className="text-center py-3 px-4 text-slate-500">Manual</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="py-3 px-4">Missing Clause Detection</td>
                  <td className="text-center py-3 px-4 text-emerald-400">✅ (16 clauses)</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                  <td className="text-center py-3 px-4">✅</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="py-3 px-4">Fee Benchmarking</td>
                  <td className="text-center py-3 px-4 text-emerald-400">✅ (8 services)</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="py-3 px-4">Liability Exposure Estimate</td>
                  <td className="text-center py-3 px-4 text-emerald-400">✅</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                  <td className="text-center py-3 px-4">Verbal</td>
                  <td className="text-center py-3 px-4 text-slate-500">❌</td>
                </tr>
                <tr>
                  <td className="py-3 px-4">Service-Specific Templates</td>
                  <td className="text-center py-3 px-4 text-emerald-400">✅ (8 types)</td>
                  <td className="text-center py-3 px-4">✅</td>
                  <td className="text-center py-3 px-4">Custom</td>
                  <td className="text-center py-3 px-4 text-slate-500">Generic</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pricing */}
      <div className="py-16">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-white text-center mb-4">Simple Pricing</h2>
          <p className="text-slate-400 text-center mb-10">One scope dispute prevented pays for 20+ years of EngageLetter.</p>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h3 className="font-semibold text-white mb-1">Free</h3>
              <div className="text-3xl font-black text-white mb-4">$0</div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>✅ 3 engagement letters</li>
                <li>✅ All 8 service templates</li>
                <li>✅ Strength scoring</li>
                <li>✅ Letter download</li>
                <li className="text-slate-600">❌ Client management</li>
                <li className="text-slate-600">❌ Portfolio intelligence</li>
              </ul>
            </div>
            <div className="bg-slate-800 border-2 border-emerald-500 rounded-xl p-6 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-emerald-500 text-white text-xs font-semibold rounded-full">
                MOST POPULAR
              </div>
              <h3 className="font-semibold text-white mb-1">Pro</h3>
              <div className="text-3xl font-black text-white mb-4">$19<span className="text-lg text-slate-400">/mo</span></div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>✅ Unlimited letters</li>
                <li>✅ All 8 service templates</li>
                <li>✅ Full intelligence suite</li>
                <li>✅ Client management</li>
                <li>✅ Portfolio analytics</li>
                <li>✅ Fee benchmarking</li>
              </ul>
            </div>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
              <h3 className="font-semibold text-white mb-1">Firm</h3>
              <div className="text-3xl font-black text-white mb-4">$49<span className="text-lg text-slate-400">/mo</span></div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>✅ Everything in Pro</li>
                <li>✅ Multi-user access</li>
                <li>✅ Custom branding</li>
                <li>✅ Priority support</li>
                <li>✅ API access</li>
                <li>✅ Bulk generation</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="bg-emerald-600/10 border-y border-emerald-500/20 py-16">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            One bad engagement letter costs more than 20 years of EngageLetter
          </h2>
          <p className="text-emerald-200/80 mb-8">
            The average scope dispute costs $10,000–$50,000 in unbilled work and legal fees. 
            EngageLetter catches missing clauses before they become expensive problems.
          </p>
          <button
            onClick={onGetStarted}
            className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-lg font-semibold transition-colors"
          >
            Generate Your First Letter Free →
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="py-8 px-6 text-center text-sm text-slate-600">
        © 2026 EngageLetter. Professional engagement letter intelligence for accountants.
      </div>
    </div>
  );
}

// ============= MAIN APP =============
export default function Home() {
  const [view, setView] = useState<View>('landing');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setView('dashboard');
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setView('dashboard');
      else setView('landing');
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  if (view === 'landing') return <LandingPage onGetStarted={() => setView('auth')} />;
  if (view === 'auth') return <AuthGate onAuth={() => setView('dashboard')} />;
  return <Dashboard />;
}
