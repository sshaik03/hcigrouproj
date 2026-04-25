import React, { useState, useMemo } from 'react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, Cell,
  LineChart, Line, CartesianGrid, Area, AreaChart
} from 'recharts';
import {
  ChevronRight, ChevronLeft, Check, Trophy, TrendingUp, Briefcase,
  Heart, Shield, MapPin, DollarSign, Sparkles, FileText, AlertTriangle,
  Info, Target, Plus, Minus, Lightbulb, ArrowRight, RefreshCw, CircleHelp
} from 'lucide-react';

const PRIORITIES_META = [
  { id: 'totalComp', label: 'Total Compensation', icon: DollarSign, desc: 'Base salary, bonus, equity, and benefits combined.', tag: 'calculated' },
  { id: 'careerGrowth', label: 'Career Growth', icon: TrendingUp, desc: 'Opportunities to learn, advance, and build skills.', tag: 'rated' },
  { id: 'workLife', label: 'Work-Life Balance', icon: Heart, desc: 'Hours, flexibility, vacation, and overall pace.', tag: 'rated' },
  { id: 'culture', label: 'Company Culture', icon: Briefcase, desc: 'Team dynamics, values, and the day to day environment.', tag: 'rated' },
  { id: 'security', label: 'Job Security', icon: Shield, desc: 'Company stability, runway, and how permanent the role feels.', tag: 'rated' },
  { id: 'location', label: 'Location & Commute', icon: MapPin, desc: 'Where the role is based and how easy it is to get there.', tag: 'rated' },
];

const RATING_ANCHORS = {
  careerGrowth: {
    1: 'Limited path. Few clear opportunities to advance.',
    3: 'Standard. You can grow but have to push for it.',
    5: 'Average. Some structure for promotion exists.',
    7: 'Strong. Good mentorship and clear ladder.',
    10: 'Exceptional. Rapid advancement and high learning rate.'
  },
  workLife: {
    1: 'Heavy hours expected. Always on culture.',
    3: 'Demanding but manageable.',
    5: 'Standard 40 to 50 hour weeks.',
    7: 'Healthy boundaries respected.',
    10: 'Excellent. Real flexibility and time off.'
  },
  culture: {
    1: 'Toxic warning signs from interviews.',
    3: 'Mixed signals. Some red flags.',
    5: 'Average. Nothing special either way.',
    7: 'Positive. Team felt good in interviews.',
    10: 'Outstanding. Genuinely excited to work with these people.'
  },
  security: {
    1: 'High risk. Layoffs likely, runway short.',
    3: 'Some uncertainty. Volatile industry.',
    5: 'Stable enough. Standard risk.',
    7: 'Solid. Profitable and growing.',
    10: 'Very secure. Established and resilient.'
  },
  location: {
    1: 'Difficult. Long commute or relocation needed.',
    3: 'Doable but inconvenient.',
    5: 'Acceptable. Standard commute.',
    7: 'Convenient. Easy access.',
    10: 'Ideal. Fully remote or perfect location.'
  }
};

const SAMPLE_OFFER_LETTER = `Dear Candidate,

We are pleased to extend an offer for the Senior Software Engineer role at Northwind Technologies.

Compensation Details:
- Base Salary: $165,000 per year
- Annual Performance Bonus: 15% target ($24,750 at target)
- Signing Bonus: $20,000 (paid in first paycheck)
- Equity Grant: $200,000 in Restricted Stock Units
- Vesting Schedule: 4 years, with a 1 year cliff (25% vests after year 1, then monthly)

Benefits Package:
- Comprehensive health, dental, and vision (employer pays $7,800/year)
- 401(k) with 5% company match
- 20 days paid time off + 12 holidays
- Hybrid: 3 days in office (San Francisco)

We need your response by Friday, March 14.

Best regards,
Northwind Talent Team`;

export default function OfferDecisionTool() {
  const [step, setStep] = useState(0);
  const [priorities, setPriorities] = useState({
    totalComp: 7,
    careerGrowth: 7,
    workLife: 6,
    culture: 5,
    security: 5,
    location: 5,
  });

  const blankOffer = (id) => ({
    id,
    company: '',
    role: '',
    location: '',
    baseSalary: 0,
    bonusPercent: 0,
    signingBonus: 0,
    rsuValue: 0,
    vestingYears: 4,
    healthInsValue: 0,
    match401kPercent: 0,
    ptoDays: 0,
    ratings: {
      careerGrowth: 5,
      workLife: 5,
      culture: 5,
      security: 5,
      location: 5,
    }
  });

  const [offers, setOffers] = useState([blankOffer('A'), blankOffer('B')]);
  const [showBreakdownModal, setShowBreakdownModal] = useState(null);
  const [breakdownText, setBreakdownText] = useState('');
  const [breakdownResult, setBreakdownResult] = useState(null);

  const updatePriority = (id, value) => {
    setPriorities(prev => ({ ...prev, [id]: value }));
  };

  const updateOffer = (id, field, value) => {
    setOffers(prev => prev.map(o => o.id === id ? { ...o, [field]: value } : o));
  };

  const updateRating = (offerId, ratingId, value) => {
    setOffers(prev => prev.map(o =>
      o.id === offerId ? { ...o, ratings: { ...o.ratings, [ratingId]: value } } : o
    ));
  };

  const parseOfferLetter = (text, targetOfferId) => {
    const result = {
      flags: [],
      extracted: {}
    };

    const baseMatch = text.match(/base\s+salary[:\s]+\$?([\d,]+)/i);
    if (baseMatch) result.extracted.baseSalary = parseInt(baseMatch[1].replace(/,/g, ''));

    const bonusMatch = text.match(/(\d+)%\s*(?:target|bonus)/i);
    if (bonusMatch) result.extracted.bonusPercent = parseInt(bonusMatch[1]);

    const signMatch = text.match(/signing\s+bonus[:\s]+\$?([\d,]+)/i);
    if (signMatch) result.extracted.signingBonus = parseInt(signMatch[1].replace(/,/g, ''));

    const rsuMatch = text.match(/\$?([\d,]+)\s*(?:in\s+)?(?:restricted\s+stock|rsu)/i);
    if (rsuMatch) result.extracted.rsuValue = parseInt(rsuMatch[1].replace(/,/g, ''));

    const vestMatch = text.match(/(\d+)\s*year/i);
    if (vestMatch) result.extracted.vestingYears = parseInt(vestMatch[1]);

    const healthMatch = text.match(/employer\s+pays\s+\$?([\d,]+)/i);
    if (healthMatch) result.extracted.healthInsValue = parseInt(healthMatch[1].replace(/,/g, ''));

    const matchMatch = text.match(/(\d+)%\s*(?:company\s+)?match/i);
    if (matchMatch) result.extracted.match401kPercent = parseInt(matchMatch[1]);

    const ptoMatch = text.match(/(\d+)\s*days?\s*(?:paid\s+time\s+off|pto|vacation)/i);
    if (ptoMatch) result.extracted.ptoDays = parseInt(ptoMatch[1]);

    if (text.match(/cliff/i)) {
      result.flags.push({
        type: 'warning',
        title: 'Vesting cliff detected',
        message: 'You will not receive any equity if you leave before the cliff date. Confirm exact cliff timing before signing.'
      });
    }
    if (text.match(/by\s+\w+,?\s*\w+\s*\d+/i) && !text.match(/year/i)) {
      result.flags.push({
        type: 'info',
        title: 'Tight response deadline',
        message: 'You can almost always ask for more time to decide. A week extension is usually granted.'
      });
    }
    if (!text.match(/relocation/i) && (text.match(/relocate/i) || text.match(/move/i))) {
      result.flags.push({
        type: 'warning',
        title: 'Relocation assistance not mentioned',
        message: 'If a move is involved, ask about relocation support. This is commonly negotiable.'
      });
    }

    return result;
  };

  const applyBreakdown = (offerId) => {
    if (!breakdownResult) return;
    const updated = { ...breakdownResult.extracted };
    setOffers(prev => prev.map(o =>
      o.id === offerId ? { ...o, ...updated } : o
    ));
    setShowBreakdownModal(null);
    setBreakdownText('');
    setBreakdownResult(null);
  };

  // ===== CALCULATIONS =====
  const calcAnnualBase = (offer) => {
    return Number(offer.baseSalary) + (Number(offer.baseSalary) * Number(offer.bonusPercent) / 100);
  };

  const calcEquityPerYear = (offer) => {
    return offer.vestingYears > 0 ? Number(offer.rsuValue) / Number(offer.vestingYears) : 0;
  };

  const calcBenefitsDollarValue = (offer) => {
    const ptoValue = (Number(offer.baseSalary) / 260) * Number(offer.ptoDays);
    const matchValue = Number(offer.baseSalary) * (Number(offer.match401kPercent) / 100);
    return Number(offer.healthInsValue) + matchValue + ptoValue;
  };

  const calcAnnualTotal = (offer) => {
    return calcAnnualBase(offer) + calcEquityPerYear(offer) + calcBenefitsDollarValue(offer);
  };

  const calcCumulativeComp = (offer, year) => {
    const annualBase = calcAnnualBase(offer);
    const benefits = calcBenefitsDollarValue(offer);
    const equityToYear = year >= offer.vestingYears
      ? Number(offer.rsuValue)
      : (Number(offer.rsuValue) / Number(offer.vestingYears)) * year;
    return (annualBase + benefits) * year + equityToYear + Number(offer.signingBonus);
  };

  const getCompScore = (offer, allOffers) => {
    const myYear5 = calcCumulativeComp(offer, 5);
    const others = allOffers.filter(o => o.id !== offer.id);
    if (others.length === 0 || myYear5 === 0) return 5;
    const otherYear5 = calcCumulativeComp(others[0], 5) || 1;
    const ratio = myYear5 / otherYear5;
    return Math.min(10, Math.max(1, 5 + (ratio - 1) * 12));
  };

  const offerScores = useMemo(() => {
    return offers.map(offer => {
      const compScore = getCompScore(offer, offers);
      const dimensionScores = {
        totalComp: compScore,
        careerGrowth: offer.ratings.careerGrowth,
        workLife: offer.ratings.workLife,
        culture: offer.ratings.culture,
        security: offer.ratings.security,
        location: offer.ratings.location,
      };

      let weightedSum = 0;
      let weightTotal = 0;
      Object.keys(priorities).forEach(p => {
        weightedSum += dimensionScores[p] * priorities[p];
        weightTotal += priorities[p];
      });

      return {
        offer,
        dimensionScores,
        weighted: weightTotal > 0 ? weightedSum / weightTotal : 0,
        compScore,
      };
    });
  }, [offers, priorities]);

  const winner = useMemo(() => {
    const sorted = [...offerScores].sort((a, b) => b.weighted - a.weighted);
    if (sorted.length < 2) return null;
    const gap = sorted[0].weighted - sorted[1].weighted;
    const confidence = Math.min(99, Math.max(51, 50 + (gap / 4) * 49));
    return { ...sorted[0], confidence: Math.round(confidence), gap, runnerUp: sorted[1] };
  }, [offerScores]);

  const formatMoney = (n) => {
    if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
    if (n >= 1000) return `$${Math.round(n / 1000)}k`;
    return `$${Math.round(n)}`;
  };

  const formatMoneyFull = (n) => `$${Math.round(n).toLocaleString()}`;

  const canAdvance = () => {
    if (step === 1) return true;
    if (step === 2) {
      return offers.every(o => o.company && o.baseSalary > 0);
    }
    if (step === 3) return true;
    return true;
  };

  const totalSteps = 4;

  return (
    <div className="min-h-screen w-full" style={{
      fontFamily: "'Geist', system-ui, sans-serif",
      background: '#FAF8F4',
      color: '#1A1815'
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500;9..144,600;9..144,700&family=Geist:wght@300;400;500;600;700&display=swap');
        .display-font { font-family: 'Fraunces', Georgia, serif; font-feature-settings: 'ss01', 'ss02'; }
        .number-font { font-family: 'Fraunces', Georgia, serif; font-variant-numeric: tabular-nums; }
        input[type=range] { -webkit-appearance: none; appearance: none; background: transparent; }
        input[type=range]::-webkit-slider-runnable-track {
          height: 4px; background: #E5DFD3; border-radius: 2px;
        }
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none; appearance: none;
          height: 22px; width: 22px; border-radius: 50%;
          background: #1A4D4A; margin-top: -9px; cursor: pointer;
          border: 3px solid #FAF8F4;
          box-shadow: 0 2px 6px rgba(26,77,74,0.25);
        }
        input[type=range]::-moz-range-track {
          height: 4px; background: #E5DFD3; border-radius: 2px;
        }
        input[type=range]::-moz-range-thumb {
          height: 22px; width: 22px; border-radius: 50%;
          background: #1A4D4A; cursor: pointer; border: 3px solid #FAF8F4;
        }
        .grain {
          background-image: radial-gradient(circle at 1px 1px, rgba(0,0,0,0.025) 1px, transparent 0);
          background-size: 6px 6px;
        }
      `}</style>

      {/* Header */}
      <header className="border-b" style={{ borderColor: '#E5DFD3' }}>
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: '#1A4D4A' }}>
              <Sparkles size={18} color="#FAF8F4" />
            </div>
            <div>
              <div className="display-font text-xl font-semibold tracking-tight">Offer Compass</div>
              <div className="text-xs opacity-60">Decide between job offers with confidence</div>
            </div>
          </div>
          {step > 0 && step < 4 && (
            <button
              onClick={() => { setStep(0); }}
              className="text-sm px-3 py-1.5 rounded-md hover:bg-stone-200/60 transition-colors flex items-center gap-1.5 opacity-70 hover:opacity-100"
            >
              <RefreshCw size={14} /> Start over
            </button>
          )}
        </div>
      </header>

      {/* Progress bar */}
      {step > 0 && step < 5 && (
        <div className="max-w-6xl mx-auto px-6 pt-6">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map((s, idx) => (
              <React.Fragment key={s}>
                <div className="flex items-center gap-2 flex-1">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                    s < step ? 'text-white' : s === step ? 'text-white' : 'opacity-40'
                  }`} style={{
                    background: s <= step ? '#1A4D4A' : 'transparent',
                    border: s > step ? '1.5px solid #C5BFB1' : 'none'
                  }}>
                    {s < step ? <Check size={14} /> : s}
                  </div>
                  <div className="text-xs font-medium uppercase tracking-wider" style={{
                    opacity: s === step ? 1 : 0.5,
                    color: s === step ? '#1A4D4A' : 'inherit'
                  }}>
                    {['Priorities', 'Offers', 'Ratings', 'Decision'][idx]}
                  </div>
                </div>
                {idx < 3 && <div className="flex-1 h-px" style={{ background: s < step ? '#1A4D4A' : '#E5DFD3' }} />}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-6 py-12 pb-32">
        {step === 0 && <WelcomeStep onStart={() => setStep(1)} />}
        {step === 1 && <PrioritiesStep priorities={priorities} updatePriority={updatePriority} />}
        {step === 2 && (
          <OffersStep
            offers={offers}
            updateOffer={updateOffer}
            onOpenBreakdown={(id) => { setShowBreakdownModal(id); setBreakdownText(''); setBreakdownResult(null); }}
          />
        )}
        {step === 3 && (
          <RatingsStep offers={offers} updateRating={updateRating} priorities={priorities} />
        )}
        {step === 4 && (
          <ResultsStep
            offers={offers}
            offerScores={offerScores}
            winner={winner}
            priorities={priorities}
            calcCumulativeComp={calcCumulativeComp}
            calcAnnualBase={calcAnnualBase}
            calcEquityPerYear={calcEquityPerYear}
            calcBenefitsDollarValue={calcBenefitsDollarValue}
            formatMoney={formatMoney}
            formatMoneyFull={formatMoneyFull}
          />
        )}
      </main>

      {/* Bottom nav */}
      {step > 0 && (
        <div className="fixed bottom-0 left-0 right-0 border-t backdrop-blur-md" style={{
          background: 'rgba(250,248,244,0.9)',
          borderColor: '#E5DFD3'
        }}>
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <button
              onClick={() => setStep(s => Math.max(0, s - 1))}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg hover:bg-stone-200/40 transition-colors text-sm"
              disabled={step === 1}
              style={{ opacity: step === 1 ? 0.3 : 1 }}
            >
              <ChevronLeft size={16} /> Back
            </button>

            <div className="text-xs opacity-60">
              Step {step} of {totalSteps}
            </div>

            {step < 4 ? (
              <button
                onClick={() => setStep(s => Math.min(4, s + 1))}
                disabled={!canAdvance()}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-medium transition-all"
                style={{
                  background: canAdvance() ? '#1A4D4A' : '#C5BFB1',
                  color: '#FAF8F4',
                  opacity: canAdvance() ? 1 : 0.5,
                  cursor: canAdvance() ? 'pointer' : 'not-allowed'
                }}
              >
                {step === 3 ? 'See My Decision' : 'Continue'} <ChevronRight size={16} />
              </button>
            ) : (
              <button
                onClick={() => setStep(0)}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-medium"
                style={{ background: '#1A4D4A', color: '#FAF8F4' }}
              >
                Start Over <RefreshCw size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Offer breakdown modal */}
      {showBreakdownModal && (
        <BreakdownModal
          offerId={showBreakdownModal}
          onClose={() => { setShowBreakdownModal(null); setBreakdownText(''); setBreakdownResult(null); }}
          text={breakdownText}
          setText={setBreakdownText}
          result={breakdownResult}
          onAnalyse={() => setBreakdownResult(parseOfferLetter(breakdownText))}
          onApply={() => applyBreakdown(showBreakdownModal)}
          onLoadSample={() => setBreakdownText(SAMPLE_OFFER_LETTER)}
          formatMoneyFull={formatMoneyFull}
        />
      )}
    </div>
  );
}

// ===== STEP COMPONENTS =====

function WelcomeStep({ onStart }) {
  return (
    <div className="max-w-3xl mx-auto pt-8">
      <div className="mb-3 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium tracking-wider uppercase" style={{
        background: '#E8E2D2', color: '#1A4D4A'
      }}>
        <Sparkles size={12} /> Built for the moment that matters
      </div>
      <h1 className="display-font text-6xl font-light leading-tight tracking-tight mb-6" style={{ color: '#1A1815' }}>
        Two offers on the table.
        <br />
        <span style={{ color: '#1A4D4A' }} className="italic font-normal">One real decision.</span>
      </h1>
      <p className="text-lg leading-relaxed opacity-75 mb-10 max-w-xl">
        Comparing job offers shouldn't mean a spreadsheet at 2am. Set what matters
        to you, drop in the numbers, and walk away knowing which offer fits your life.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
        {[
          { icon: Target, title: 'Your priorities, weighted', desc: 'Career growth, comp, work life. You set the weights.' },
          { icon: DollarSign, title: 'Full picture comp', desc: 'Salary, equity, benefits. Year one, three, and five.' },
          { icon: Trophy, title: 'A clear answer', desc: 'See the winner, the why, and what to negotiate.' },
        ].map((c, i) => (
          <div key={i} className="p-5 rounded-2xl border" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.5)' }}>
            <c.icon size={20} style={{ color: '#1A4D4A' }} className="mb-3" />
            <div className="font-semibold text-sm mb-1.5">{c.title}</div>
            <div className="text-sm opacity-70 leading-relaxed">{c.desc}</div>
          </div>
        ))}
      </div>

      <button
        onClick={onStart}
        className="group inline-flex items-center gap-3 px-7 py-3.5 rounded-full text-base font-medium transition-all hover:scale-[1.02]"
        style={{ background: '#1A4D4A', color: '#FAF8F4' }}
      >
        Start your comparison
        <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
      </button>
      <div className="mt-4 text-xs opacity-50">Takes about 4 minutes. No account needed.</div>
    </div>
  );
}

function PrioritiesStep({ priorities, updatePriority }) {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-2 text-xs uppercase tracking-widest opacity-60 font-medium">Step 1</div>
      <h2 className="display-font text-4xl font-light tracking-tight mb-3">What matters to you?</h2>
      <p className="opacity-70 leading-relaxed mb-10 max-w-xl">
        Drag each slider to weight how much each factor counts in your decision.
        Higher means more important. There's no right answer here, just what's true for you.
      </p>

      <div className="space-y-7">
        {PRIORITIES_META.map(p => {
          const Icon = p.icon;
          const v = priorities[p.id];
          return (
            <div key={p.id} className="rounded-2xl border p-5" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.55)' }}>
              <div className="flex items-start justify-between gap-4 mb-1">
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: '#E8E2D2' }}>
                    <Icon size={16} style={{ color: '#1A4D4A' }} />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-sm flex items-center gap-2">
                      {p.label}
                      {p.tag === 'calculated' && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: '#1A4D4A', color: '#FAF8F4' }}>
                          AUTO
                        </span>
                      )}
                    </div>
                    <div className="text-sm opacity-65 mt-0.5 leading-relaxed">{p.desc}</div>
                  </div>
                </div>
                <div className="number-font text-3xl font-medium" style={{ color: '#1A4D4A' }}>
                  {v}
                </div>
              </div>
              <div className="mt-2">
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={v}
                  onChange={(e) => updatePriority(p.id, parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] uppercase tracking-wider opacity-50 mt-1">
                  <span>Less important</span>
                  <span>Critical</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 p-4 rounded-xl flex gap-3 text-sm" style={{ background: '#F1ECDF' }}>
        <Info size={18} style={{ color: '#1A4D4A' }} className="flex-shrink-0 mt-0.5" />
        <div className="opacity-80">
          <span className="font-semibold">Why "Total Compensation" is auto.</span> We calculate this from your offer details so the numbers stay objective. Everything else is your call.
        </div>
      </div>
    </div>
  );
}

function OffersStep({ offers, updateOffer, onOpenBreakdown }) {
  return (
    <div>
      <div className="mb-2 text-xs uppercase tracking-widest opacity-60 font-medium">Step 2</div>
      <h2 className="display-font text-4xl font-light tracking-tight mb-3">Tell us about each offer</h2>
      <p className="opacity-70 leading-relaxed mb-8 max-w-xl">
        Fill in what you know. Skip what you don't. Have an offer letter? Click "Auto-fill from offer letter" to extract the details.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {offers.map((offer, idx) => (
          <OfferCard
            key={offer.id}
            offer={offer}
            label={`Offer ${offer.id}`}
            updateOffer={updateOffer}
            onOpenBreakdown={() => onOpenBreakdown(offer.id)}
          />
        ))}
      </div>
    </div>
  );
}

function OfferCard({ offer, label, updateOffer, onOpenBreakdown }) {
  return (
    <div className="rounded-2xl border overflow-hidden" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.6)' }}>
      <div className="px-5 py-4 flex items-center justify-between border-b" style={{ borderColor: '#E5DFD3', background: '#F1ECDF' }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md flex items-center justify-center display-font font-semibold" style={{ background: '#1A4D4A', color: '#FAF8F4' }}>
            {offer.id}
          </div>
          <div className="font-semibold">{label}</div>
        </div>
        <button
          onClick={onOpenBreakdown}
          className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors hover:bg-white/80"
          style={{ background: 'rgba(255,255,255,0.7)', color: '#1A4D4A' }}
        >
          <FileText size={12} /> Auto-fill from letter
        </button>
      </div>

      <div className="p-5 space-y-5">
        <Section title="The basics">
          <Field label="Company" value={offer.company} onChange={(v) => updateOffer(offer.id, 'company', v)} placeholder="e.g. Northwind" />
          <Field label="Role" value={offer.role} onChange={(v) => updateOffer(offer.id, 'role', v)} placeholder="e.g. Senior Engineer" />
          <Field label="Location" value={offer.location} onChange={(v) => updateOffer(offer.id, 'location', v)} placeholder="e.g. San Francisco, hybrid" />
        </Section>

        <Section title="Salary & cash">
          <NumberField label="Base salary" prefix="$" suffix="/year" value={offer.baseSalary} onChange={(v) => updateOffer(offer.id, 'baseSalary', v)} placeholder="160000" />
          <NumberField label="Annual bonus" suffix="% target" value={offer.bonusPercent} onChange={(v) => updateOffer(offer.id, 'bonusPercent', v)} placeholder="15" />
          <NumberField label="Signing bonus" prefix="$" value={offer.signingBonus} onChange={(v) => updateOffer(offer.id, 'signingBonus', v)} placeholder="20000" />
        </Section>

        <Section title="Equity">
          <NumberField label="Total RSU value" prefix="$" suffix="grant" value={offer.rsuValue} onChange={(v) => updateOffer(offer.id, 'rsuValue', v)} placeholder="200000" />
          <NumberField label="Vesting schedule" suffix="years" value={offer.vestingYears} onChange={(v) => updateOffer(offer.id, 'vestingYears', v)} placeholder="4" />
        </Section>

        <Section title="Benefits" highlight>
          <NumberField label="Health insurance" prefix="$" suffix="/year (employer pays)" value={offer.healthInsValue} onChange={(v) => updateOffer(offer.id, 'healthInsValue', v)} placeholder="7800" tooltip="Roughly what your employer contributes annually toward your health, dental, and vision premiums. If unknown, $7,000 to $9,000 is typical for a US employer." />
          <NumberField label="401(k) match" suffix="% of base" value={offer.match401kPercent} onChange={(v) => updateOffer(offer.id, 'match401kPercent', v)} placeholder="5" tooltip="The percentage of your base salary your employer matches in retirement contributions. Typical range is 3 to 6 percent." />
          <NumberField label="Paid time off" suffix="days" value={offer.ptoDays} onChange={(v) => updateOffer(offer.id, 'ptoDays', v)} placeholder="20" tooltip="Including vacation but excluding standard public holidays. We convert this to a dollar value based on your daily rate." />
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children, highlight }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-widest font-semibold mb-3 flex items-center gap-2" style={{ color: highlight ? '#1A4D4A' : '#1A1815', opacity: highlight ? 1 : 0.6 }}>
        {title}
        {highlight && <span className="text-[9px] px-1.5 py-0.5 rounded font-medium normal-case tracking-normal" style={{ background: '#E8E2D2' }}>Often missed</span>}
      </div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="block text-xs font-medium opacity-70 mb-1">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg text-sm border outline-none transition-colors focus:border-stone-500"
        style={{ borderColor: '#E5DFD3', background: '#FAF8F4' }}
      />
    </div>
  );
}

function NumberField({ label, value, onChange, placeholder, prefix, suffix, tooltip }) {
  const [showTip, setShowTip] = useState(false);
  return (
    <div className="relative">
      <label className="block text-xs font-medium opacity-70 mb-1 flex items-center gap-1.5">
        {label}
        {tooltip && (
          <button
            onMouseEnter={() => setShowTip(true)}
            onMouseLeave={() => setShowTip(false)}
            className="opacity-50 hover:opacity-100 transition-opacity"
          >
            <CircleHelp size={11} />
          </button>
        )}
      </label>
      {showTip && tooltip && (
        <div className="absolute z-10 top-7 left-0 right-0 p-2.5 rounded-md text-[11px] leading-snug shadow-lg" style={{ background: '#1A1815', color: '#FAF8F4' }}>
          {tooltip}
        </div>
      )}
      <div className="flex items-center rounded-lg border overflow-hidden focus-within:border-stone-500 transition-colors" style={{ borderColor: '#E5DFD3', background: '#FAF8F4' }}>
        {prefix && <span className="pl-3 text-sm opacity-60">{prefix}</span>}
        <input
          type="number"
          value={value || ''}
          onChange={(e) => onChange(e.target.value === '' ? 0 : parseFloat(e.target.value))}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 text-sm bg-transparent outline-none number-font"
        />
        {suffix && <span className="pr-3 text-xs opacity-60 whitespace-nowrap">{suffix}</span>}
      </div>
    </div>
  );
}

function RatingsStep({ offers, updateRating, priorities }) {
  const ratedDimensions = PRIORITIES_META.filter(p => p.tag === 'rated');

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-2 text-xs uppercase tracking-widest opacity-60 font-medium">Step 3</div>
      <h2 className="display-font text-4xl font-light tracking-tight mb-3">Rate the things numbers can't measure.</h2>
      <p className="opacity-70 leading-relaxed mb-8 max-w-2xl">
        Comp is automatic. Everything else needs your gut. Rate each offer on a scale of 1 to 10 for these factors. Use the anchor descriptions if you're unsure.
      </p>

      <div className="p-4 rounded-xl mb-8 flex gap-3 text-sm" style={{ background: '#F1ECDF' }}>
        <Lightbulb size={18} style={{ color: '#1A4D4A' }} className="flex-shrink-0 mt-0.5" />
        <div className="opacity-80">
          <span className="font-semibold">These ratings are yours to make.</span> Think back to interviews, what you've heard from people there, and your honest read. We're not guessing for you.
        </div>
      </div>

      <div className="space-y-6">
        {ratedDimensions.map(dim => {
          const Icon = dim.icon;
          const anchors = RATING_ANCHORS[dim.id] || {};
          return (
            <div key={dim.id} className="rounded-2xl border p-6" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.6)' }}>
              <div className="flex items-start gap-3 mb-5">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: '#E8E2D2' }}>
                  <Icon size={18} style={{ color: '#1A4D4A' }} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-base">{dim.label}</h3>
                  <p className="text-sm opacity-70 leading-relaxed mt-0.5">{dim.desc}</p>
                </div>
                <div className="text-xs opacity-60 px-2 py-1 rounded" style={{ background: '#F1ECDF' }}>
                  Weight: {priorities[dim.id]}/10
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {offers.map(offer => (
                  <div key={offer.id} className="p-4 rounded-xl" style={{ background: '#F8F4EA' }}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-semibold" style={{ background: '#1A4D4A', color: '#FAF8F4' }}>
                          {offer.id}
                        </div>
                        <span className="text-sm font-semibold">{offer.company || `Offer ${offer.id}`}</span>
                      </div>
                      <div className="number-font text-2xl font-medium" style={{ color: '#1A4D4A' }}>
                        {offer.ratings[dim.id]}
                      </div>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={offer.ratings[dim.id]}
                      onChange={(e) => updateRating(offer.id, dim.id, parseInt(e.target.value))}
                      className="w-full"
                    />
                    <div className="text-xs leading-snug mt-2 opacity-75 italic min-h-[28px]">
                      "{anchors[offer.ratings[dim.id]] || anchors[Math.round(offer.ratings[dim.id] / 2) * 2] || ''}"
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ResultsStep({ offers, offerScores, winner, priorities, calcCumulativeComp, calcAnnualBase, calcEquityPerYear, calcBenefitsDollarValue, formatMoney, formatMoneyFull }) {
  if (!winner) return null;

  const compData = [1, 2, 3, 4, 5].map(year => ({
    year: `Year ${year}`,
    [offers[0].company || 'Offer A']: Math.round(calcCumulativeComp(offers[0], year)),
    [offers[1].company || 'Offer B']: Math.round(calcCumulativeComp(offers[1], year)),
  }));

  const radarData = PRIORITIES_META.map(p => ({
    dim: p.label.split(' ')[0],
    [offers[0].company || 'Offer A']: offerScores[0].dimensionScores[p.id],
    [offers[1].company || 'Offer B']: offerScores[1].dimensionScores[p.id],
  }));

  const breakdownData = PRIORITIES_META.map(p => {
    const aWeighted = offerScores[0].dimensionScores[p.id] * priorities[p.id];
    const bWeighted = offerScores[1].dimensionScores[p.id] * priorities[p.id];
    const diff = (offerScores[0].dimensionScores[p.id] - offerScores[1].dimensionScores[p.id]) * priorities[p.id];
    return {
      label: p.label,
      icon: p.icon,
      aScore: offerScores[0].dimensionScores[p.id],
      bScore: offerScores[1].dimensionScores[p.id],
      weight: priorities[p.id],
      diff,
      winnerSide: diff > 0 ? 'A' : diff < 0 ? 'B' : 'tie',
    };
  });

  const winnerName = winner.offer.company || `Offer ${winner.offer.id}`;
  const runnerName = winner.runnerUp.offer.company || `Offer ${winner.runnerUp.offer.id}`;

  // Negotiation suggestions
  const negotiationSuggestions = [];
  const winningBase = winner.offer.baseSalary;
  const losingBase = winner.runnerUp.offer.baseSalary;

  if (winningBase > 0 && losingBase > winningBase) {
    negotiationSuggestions.push({
      type: 'leverage',
      title: 'Use the higher base from the other offer',
      detail: `${runnerName} is offering $${(losingBase - winningBase).toLocaleString()} more in base. You can ask ${winnerName} to match or close the gap.`
    });
  }
  if (winner.offer.signingBonus < 10000) {
    negotiationSuggestions.push({
      type: 'ask',
      title: 'Sign on bonus is often easy money',
      detail: 'Signing bonuses come from a different budget than salary. Asking for $10k to $25k extra is rarely controversial.'
    });
  }
  if (winner.offer.match401kPercent < 4) {
    negotiationSuggestions.push({
      type: 'check',
      title: 'Confirm the 401(k) match details',
      detail: 'Some employers have a vesting schedule on the match itself. Worth asking how soon the match becomes yours.'
    });
  }
  if (winner.offer.ptoDays < 20) {
    negotiationSuggestions.push({
      type: 'ask',
      title: 'PTO is often negotiable',
      detail: 'Asking for 5 extra days is one of the lowest cost asks for the company. Common to be granted.'
    });
  }

  return (
    <div>
      <div className="mb-2 text-xs uppercase tracking-widest opacity-60 font-medium">Step 4 · Your Decision</div>

      {/* Winner banner */}
      <div className="rounded-3xl p-8 mb-8 relative overflow-hidden" style={{ background: '#1A4D4A', color: '#FAF8F4' }}>
        <div className="grain absolute inset-0 opacity-30" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-3 opacity-80 text-xs uppercase tracking-widest font-medium">
            <Trophy size={14} /> Recommended choice
          </div>
          <div className="display-font text-6xl font-light tracking-tight mb-2">
            {winnerName}
          </div>
          <div className="text-xl opacity-85 mb-6 italic display-font font-light">
            wins by {winner.gap.toFixed(1)} points across your priorities
          </div>

          <div className="flex items-baseline gap-3">
            <div className="number-font text-7xl font-light" style={{ color: '#E8E2D2' }}>
              {winner.confidence}%
            </div>
            <div className="text-sm opacity-80 leading-tight">
              confidence<br />
              based on your weights
            </div>
          </div>
        </div>
      </div>

      {/* Why X wins */}
      <div className="rounded-2xl border p-7 mb-8" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.6)' }}>
        <div className="flex items-center gap-2 mb-5">
          <Lightbulb size={18} style={{ color: '#1A4D4A' }} />
          <h3 className="display-font text-2xl font-medium">Why {winnerName} wins</h3>
        </div>
        <div className="space-y-3">
          {breakdownData
            .filter(b => b.winnerSide !== 'tie')
            .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
            .slice(0, 4)
            .map((b, i) => {
              const Icon = b.icon;
              const winsForWinner = (winner.offer.id === 'A' && b.winnerSide === 'A') || (winner.offer.id === 'B' && b.winnerSide === 'B');
              return (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg" style={{ background: winsForWinner ? '#F0EFDD' : '#FBEFE6' }}>
                  <Icon size={16} className="mt-0.5 flex-shrink-0" style={{ color: '#1A4D4A' }} />
                  <div className="flex-1 text-sm">
                    <span className="font-semibold">{b.label}.</span>{' '}
                    {winsForWinner ? (
                      <>Scores {b.aScore.toFixed(1)} vs {b.bScore.toFixed(1)}, and you weighted this {b.weight}/10.</>
                    ) : (
                      <>You scored {runnerName} higher here ({b.bScore.toFixed(1)} vs {b.aScore.toFixed(1)}), but the gap was outweighed by other factors.</>
                    )}
                  </div>
                  <div className="text-xs font-semibold px-2 py-1 rounded" style={{
                    background: winsForWinner ? '#1A4D4A' : '#C77B5C',
                    color: '#FAF8F4'
                  }}>
                    {winsForWinner ? `+${Math.abs(b.diff).toFixed(1)}` : `−${Math.abs(b.diff).toFixed(1)}`}
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Compensation projection */}
      <div className="rounded-2xl border p-7 mb-8" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.6)' }}>
        <div className="flex items-center gap-2 mb-2">
          <DollarSign size={18} style={{ color: '#1A4D4A' }} />
          <h3 className="display-font text-2xl font-medium">Total compensation over time</h3>
        </div>
        <p className="text-sm opacity-65 mb-6">Cumulative dollar value, including base, bonus, equity vesting, signing bonus, and benefits.</p>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {[1, 3, 5].map(year => {
            const a = calcCumulativeComp(offers[0], year);
            const b = calcCumulativeComp(offers[1], year);
            const aBetter = a > b;
            return (
              <div key={year} className="p-4 rounded-xl" style={{ background: '#F8F4EA' }}>
                <div className="text-xs uppercase tracking-wider opacity-60 mb-2 font-medium">After year {year}</div>
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <div className="text-xs opacity-70">{offers[0].company || 'A'}</div>
                    <div className={`number-font text-base font-medium ${aBetter ? '' : 'opacity-60'}`} style={{ color: aBetter ? '#1A4D4A' : '#1A1815' }}>
                      {formatMoney(a)}
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <div className="text-xs opacity-70">{offers[1].company || 'B'}</div>
                    <div className={`number-font text-base font-medium ${!aBetter ? '' : 'opacity-60'}`} style={{ color: !aBetter ? '#1A4D4A' : '#1A1815' }}>
                      {formatMoney(b)}
                    </div>
                  </div>
                  <div className="text-[11px] pt-1.5 mt-1.5 border-t" style={{ borderColor: '#E5DFD3' }}>
                    Δ {formatMoney(Math.abs(a - b))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={compData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1A4D4A" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#1A4D4A" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorB" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C77B5C" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#C77B5C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#1A1815' }} stroke="#C5BFB1" />
              <YAxis tick={{ fontSize: 11, fill: '#1A1815' }} stroke="#C5BFB1" tickFormatter={(v) => formatMoney(v)} />
              <Tooltip contentStyle={{ background: '#FAF8F4', border: '1px solid #E5DFD3', borderRadius: 8 }} formatter={(v) => formatMoneyFull(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey={offers[0].company || 'Offer A'} stroke="#1A4D4A" strokeWidth={2.5} fill="url(#colorA)" />
              <Area type="monotone" dataKey={offers[1].company || 'Offer B'} stroke="#C77B5C" strokeWidth={2.5} fill="url(#colorB)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Radar chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="rounded-2xl border p-7" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.6)' }}>
          <h3 className="display-font text-xl font-medium mb-1">Priority alignment</h3>
          <p className="text-xs opacity-65 mb-4">How each offer scores across your six priorities.</p>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#E5DFD3" />
                <PolarAngleAxis dataKey="dim" tick={{ fontSize: 11, fill: '#1A1815' }} />
                <PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fontSize: 9, fill: '#777' }} />
                <Radar name={offers[0].company || 'Offer A'} dataKey={offers[0].company || 'Offer A'} stroke="#1A4D4A" fill="#1A4D4A" fillOpacity={0.35} strokeWidth={2} />
                <Radar name={offers[1].company || 'Offer B'} dataKey={offers[1].company || 'Offer B'} stroke="#C77B5C" fill="#C77B5C" fillOpacity={0.25} strokeWidth={2} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border p-7" style={{ borderColor: '#E5DFD3', background: 'rgba(255,255,255,0.6)' }}>
          <h3 className="display-font text-xl font-medium mb-1">Weighted breakdown</h3>
          <p className="text-xs opacity-65 mb-4">Each dimension's contribution to the total, after weights.</p>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownData.map(b => ({ name: b.label.split(' ')[0], A: b.aScore * b.weight, B: b.bScore * b.weight }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#1A1815' }} stroke="#C5BFB1" />
                <YAxis tick={{ fontSize: 11, fill: '#1A1815' }} stroke="#C5BFB1" />
                <Tooltip contentStyle={{ background: '#FAF8F4', border: '1px solid #E5DFD3', borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="A" name={offers[0].company || 'Offer A'} fill="#1A4D4A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="B" name={offers[1].company || 'Offer B'} fill="#C77B5C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Negotiation suggestions */}
      {negotiationSuggestions.length > 0 && (
        <div className="rounded-2xl border p-7 mb-8" style={{ borderColor: '#E5DFD3', background: '#F8F4EA' }}>
          <div className="flex items-center gap-2 mb-2">
            <Target size={18} style={{ color: '#1A4D4A' }} />
            <h3 className="display-font text-2xl font-medium">Before you sign, consider asking for these</h3>
          </div>
          <p className="text-sm opacity-70 mb-5 leading-relaxed">Negotiation moves we noticed based on the gap between your offers.</p>
          <div className="space-y-3">
            {negotiationSuggestions.map((s, i) => (
              <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-white/50">
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: '#1A4D4A', color: '#FAF8F4' }}>
                  {i + 1}
                </div>
                <div>
                  <div className="font-semibold text-sm">{s.title}</div>
                  <div className="text-sm opacity-75 mt-1 leading-relaxed">{s.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Final summary box */}
      <div className="rounded-2xl p-7 text-center" style={{ background: '#1A1815', color: '#FAF8F4' }}>
        <div className="display-font text-2xl font-light italic mb-2 opacity-90">"You weighted what mattered, you scored what was real, and the maths agrees."</div>
        <div className="text-sm opacity-60 mt-4">This tool gives you confidence, not certainty. Trust the process and trust your read.</div>
      </div>
    </div>
  );
}

function BreakdownModal({ offerId, onClose, text, setText, result, onAnalyse, onApply, onLoadSample, formatMoneyFull }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(26, 24, 21, 0.6)' }} onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        style={{ background: '#FAF8F4' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: '#E5DFD3' }}>
          <div>
            <div className="display-font text-xl font-medium">Auto-fill from offer letter</div>
            <div className="text-xs opacity-60 mt-0.5">Paste your offer letter and we'll extract the details for Offer {offerId}.</div>
          </div>
          <button onClick={onClose} className="text-2xl opacity-50 hover:opacity-100 transition-opacity">×</button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {!result ? (
            <>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs uppercase tracking-widest font-semibold opacity-60">Paste offer letter</label>
                <button onClick={onLoadSample} className="text-xs underline opacity-70 hover:opacity-100">Load sample for demo</button>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the full text of your offer letter here..."
                className="w-full h-72 p-4 rounded-lg border text-sm font-mono leading-relaxed outline-none focus:border-stone-500 transition-colors"
                style={{ borderColor: '#E5DFD3', background: '#FFF', resize: 'none' }}
              />
              <button
                onClick={onAnalyse}
                disabled={!text}
                className="mt-4 w-full py-3 rounded-lg font-medium text-sm transition-all"
                style={{
                  background: text ? '#1A4D4A' : '#C5BFB1',
                  color: '#FAF8F4',
                  cursor: text ? 'pointer' : 'not-allowed',
                  opacity: text ? 1 : 0.5
                }}
              >
                Analyse offer letter
              </button>
            </>
          ) : (
            <>
              <div className="mb-5">
                <div className="text-xs uppercase tracking-widest font-semibold opacity-60 mb-3">Extracted details</div>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(result.extracted).map(([k, v]) => {
                    const labels = {
                      baseSalary: 'Base salary', bonusPercent: 'Bonus %', signingBonus: 'Signing bonus',
                      rsuValue: 'RSU value', vestingYears: 'Vesting years', healthInsValue: 'Health insurance',
                      match401kPercent: '401(k) match', ptoDays: 'PTO days'
                    };
                    const isPercent = k === 'bonusPercent' || k === 'match401kPercent';
                    const isMoney = ['baseSalary', 'signingBonus', 'rsuValue', 'healthInsValue'].includes(k);
                    return (
                      <div key={k} className="p-3 rounded-lg" style={{ background: '#F1ECDF' }}>
                        <div className="text-[11px] uppercase tracking-wider opacity-60">{labels[k] || k}</div>
                        <div className="number-font text-lg font-medium mt-0.5" style={{ color: '#1A4D4A' }}>
                          {isMoney ? formatMoneyFull(v) : isPercent ? `${v}%` : v}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {result.flags.length > 0 && (
                <div className="mb-5">
                  <div className="text-xs uppercase tracking-widest font-semibold opacity-60 mb-3">Flags to consider</div>
                  <div className="space-y-2">
                    {result.flags.map((f, i) => (
                      <div key={i} className="p-3 rounded-lg flex gap-3" style={{ background: f.type === 'warning' ? '#FBEFE6' : '#F0EFDD' }}>
                        <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" style={{ color: f.type === 'warning' ? '#C77B5C' : '#1A4D4A' }} />
                        <div className="text-sm">
                          <div className="font-semibold">{f.title}</div>
                          <div className="opacity-75 mt-0.5 leading-relaxed">{f.message}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 rounded-lg text-sm border"
                  style={{ borderColor: '#1A4D4A', color: '#1A4D4A' }}
                >
                  Cancel
                </button>
                <button
                  onClick={onApply}
                  className="flex-1 py-3 rounded-lg text-sm font-medium"
                  style={{ background: '#1A4D4A', color: '#FAF8F4' }}
                >
                  Apply to Offer {offerId}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
