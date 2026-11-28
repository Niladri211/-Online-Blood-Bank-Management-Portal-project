import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { BloodBank, ComponentType } from '../types';
import { ThreeBloodVisual } from './ThreeBloodVisual';
import {
  Search,
  Droplet,
  Heart,
  ShieldCheck,
  Building2,
  Calendar,
  AlertCircle,
  Clock,
  ArrowRight,
  HelpCircle,
  ChevronDown,
  Check,
  CheckCircle,
  Lock,
  Layers,
  Thermometer,
  Award,
  Hospital,
  Activity,
  UserCheck,
} from 'lucide-react';

interface LandingPageProps {
  onGoToDashboard: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenDocs: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGoToDashboard,
  onOpenAuth,
  onOpenDocs,
}) => {
  // Availability search filters
  const [bloodGroup, setBloodGroup] = useState<string>('');
  const [componentType, setComponentType] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [availabilityData, setAvailabilityData] = useState<{
    totalAvailable: number;
    lastUpdated: string;
    clinicalDisclaimer: string;
    units: any[];
    matrix: Record<string, Record<string, number>>;
  } | null>(null);
  const [searching, setSearching] = useState(false);

  // Blood banks catalog
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);

  // FAQ accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Selected group for compatibility matrix simulator
  const [selectedCompatGroup, setSelectedCompatGroup] = useState<string>('O-');

  useEffect(() => {
    fetchAvailability();
    loadBloodBanks();
  }, []);

  const fetchAvailability = async () => {
    try {
      setSearching(true);
      const res = await api.getAvailability({
        bloodGroup: bloodGroup || undefined,
        componentType: componentType || undefined,
        city: city || undefined,
      });
      setAvailabilityData(res);
    } catch (err) {
      console.error('Availability fetch error:', err);
    } finally {
      setSearching(false);
    }
  };

  const loadBloodBanks = async () => {
    try {
      const data = await api.getBloodBanks();
      setBloodBanks(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAvailability();
  };

  const scrollToSearch = () => {
    const el = document.getElementById('availability-search-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Compatibility rules
  const compatibilityRules: Record<string, { canGiveTo: string[]; canReceiveFrom: string[] }> = {
    'O-': {
      canGiveTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
      canReceiveFrom: ['O-'],
    },
    'O+': {
      canGiveTo: ['O+', 'A+', 'B+', 'AB+'],
      canReceiveFrom: ['O+', 'O-'],
    },
    'A-': {
      canGiveTo: ['A-', 'A+', 'AB-', 'AB+'],
      canReceiveFrom: ['A-', 'O-'],
    },
    'A+': {
      canGiveTo: ['A+', 'AB+'],
      canReceiveFrom: ['A+', 'A-', 'O+', 'O-'],
    },
    'B-': {
      canGiveTo: ['B-', 'B+', 'AB-', 'AB+'],
      canReceiveFrom: ['B-', 'O-'],
    },
    'B+': {
      canGiveTo: ['B+', 'AB+'],
      canReceiveFrom: ['B+', 'B-', 'O+', 'O-'],
    },
    'AB-': {
      canGiveTo: ['AB-', 'AB+'],
      canReceiveFrom: ['AB-', 'A-', 'B-', 'O-'],
    },
    'AB+': {
      canGiveTo: ['AB+'],
      canReceiveFrom: ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
    },
  };

  const faqs = [
    {
      q: 'Who is eligible to donate blood through LifeFlow?',
      a: 'Donors must be between 18 and 65 years old, weigh at least 50 kg (110 lbs), have a healthy hemoglobin level (>= 12.5 g/dL), and pass pre-donation clinical screening. Male donors can donate whole blood every 90 days; female donors every 120 days.',
    },
    {
      q: 'How does LifeFlow prevent concurrent over-allocation or double booking of blood units?',
      a: 'LifeFlow enforces pessimistic row-level locking (@Lock(LockModeType.PESSIMISTIC_WRITE) in Spring Data JPA and SERIALIZABLE isolation in database transactions). When staff initiate a reservation, the specific unit is atomically marked RESERVED, preventing any competing request from seizing the unit.',
    },
    {
      q: 'What laboratory screenings are performed on collected blood units?',
      a: 'Every collected unit undergoes strict 5-point pathogen screening: HIV 1/2 antibodies, Hepatitis B surface antigen (HBsAg), Hepatitis C antibodies (HCV), Syphilis serology (VDRL), and Malaria parasite examination before being certified AVAILABLE.',
    },
    {
      q: 'What is the shelf life of each blood component?',
      a: 'Random Donor Platelets (RDP) remain viable for up to 5 days under continuous agitation at 20-24°C; Packed Red Blood Cells (PRBC) remain viable for 42 days at 2-6°C; Fresh Frozen Plasma (FFP) and Cryoprecipitate last up to 365 days in deep freeze (-30°C).',
    },
    {
      q: 'Is this portal a direct replacement for clinical blood release?',
      a: 'No. LifeFlow is an enterprise management system designed for final-year engineering evaluation. Physical clinical cross-matching, blood grouping re-confirmation, and doctor authorization are mandatory before physical transfusion.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-red-600 selection:text-white">
      {/* 1. CINEMATIC 3D HERO SECTION */}
      <section className="relative overflow-hidden pt-8 pb-24 px-4 sm:px-6 lg:px-8 border-b border-red-950/60 bg-gradient-to-b from-slate-950 via-slate-900 to-red-950/30">
        {/* Subtle grid background */}
        <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left Column: Headlines & CTA */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-red-950/80 border border-red-800/60 rounded-full text-xs font-semibold text-red-200 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
              <span>Centralized Hospital &amp; Blood Bank Coordination Network</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
              Every Drop <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-rose-400 to-red-600">Tracked.</span>
              <br />
              Every Life <span className="underline decoration-red-600 decoration-wavy decoration-2">Protected.</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              LifeFlow is a multi-role blood bank management system engineered for clinical precision. Featuring
              real-time component availability, pessimistic concurrency locking against over-allocation, and verifiable
              audit trails from donor to patient.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={scrollToSearch}
                className="px-6 py-3.5 bg-red-700 hover:bg-red-600 text-white rounded-xl font-bold text-xs sm:text-sm shadow-xl shadow-red-950/60 transition-all flex items-center gap-2 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Search className="w-4 h-4" />
                <span>Find Blood Units</span>
              </button>

              <button
                onClick={() => onOpenAuth('register')}
                className="px-6 py-3.5 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-white rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Heart className="w-4 h-4 text-red-400" />
                <span>Become a Donor</span>
              </button>

              <button
                onClick={() => onOpenAuth('login')}
                className="px-5 py-3.5 text-xs sm:text-sm text-slate-300 hover:text-white underline font-semibold cursor-pointer"
              >
                Sign In to Portal
              </button>
            </div>

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-6 border-t border-slate-800/80">
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-red-950/60 text-red-400 border border-red-900/40">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-bold text-white">Atomic Locking</h2>
                  <p className="text-[11px] text-slate-400">Zero double-allocation</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-900/40">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-bold text-white">5-Point Screening</h2>
                  <p className="text-[11px] text-slate-400">Pathogen laboratory clearance</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 col-span-2 sm:col-span-1">
                <div className="p-1.5 rounded-lg bg-blue-950/60 text-blue-400 border border-blue-900/40">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs font-bold text-white">Shelf-Life Engine</h2>
                  <p className="text-[11px] text-slate-400">Component expiry tracking</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: 3D Interactive WebGL Visual Experience */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <ThreeBloodVisual />
          </div>
        </div>
      </section>

      {/* 2. LIVE BLOOD AVAILABILITY SEARCH SECTION */}
      <section id="availability-search-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 w-full">
        <div className="bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-800 gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400 uppercase tracking-wider">
                <Search className="w-4 h-4" />
                <span>Live PostgreSQL Availability Query</span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1">Search Available Screened Inventory</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Filtered dynamically from active blood bank Cold Storage Vaults. Excludes reserved, expired, and quarantined units.
              </p>
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
              <Clock className="w-3.5 h-3.5 text-red-400" />
              <span>
                Updated: {availabilityData ? new Date(availabilityData.lastUpdated).toLocaleTimeString() : 'Live'}
              </span>
            </div>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-6">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">ABO / Rh Blood Group</label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full px-3 py-2 border border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-slate-800 text-white"
              >
                <option value="">All ABO/Rh Groups</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Blood Component</label>
              <select
                value={componentType}
                onChange={(e) => setComponentType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-slate-800 text-white"
              >
                <option value="">All Components</option>
                <option value="WHOLE_BLOOD">Whole Blood</option>
                <option value="PACKED_RBC">Packed Red Blood Cells (PRBC)</option>
                <option value="PLATELETS">Random Donor Platelets (RDP)</option>
                <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP)</option>
                <option value="CRYOPRECIPITATE">Cryoprecipitate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">City / Metropolitan Area</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Metro City or Oakland"
                className="w-full px-3 py-2 border border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden bg-slate-800 text-white placeholder-slate-500"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={searching}
                className="w-full py-2.5 px-4 bg-red-700 hover:bg-red-600 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{searching ? 'Querying...' : 'Filter Stock'}</span>
              </button>
            </div>
          </form>

          {/* Availability Matrix by Blood Group */}
          <div className="mt-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
              <span>Verified Stock Matrix (Available Units)</span>
              <span className="text-[11px] text-slate-500">Live Telemetry</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2.5">
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => {
                const totalUnits = availabilityData?.units
                  ? availabilityData.units.filter((u: any) => u.bloodGroup === bg).length
                  : 0;
                return (
                  <div
                    key={bg}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      totalUnits > 0
                        ? 'border-red-800/80 bg-red-950/40 text-red-200'
                        : 'border-slate-800 bg-slate-950 text-slate-500 opacity-60'
                    }`}
                  >
                    <div className="text-xs font-black text-white">{bg}</div>
                    <div className="text-xl font-black text-red-400 mt-1">{totalUnits}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">units</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Inventory Results Table */}
          <div className="mt-6 border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <div className="px-4 py-3 border-b border-slate-800 text-xs font-semibold text-slate-300 flex justify-between items-center bg-slate-900/60">
              <span>Matching Available Blood Units ({availabilityData?.units.length || 0})</span>
              <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> 5-Point Pathogen Screened
              </span>
            </div>

            <div className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto text-xs">
              {availabilityData?.units.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  No units currently match your filters. Please broaden your search criteria.
                </div>
              ) : (
                availabilityData?.units.map((unit: any) => (
                  <div
                    key={unit.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-red-900/60 border border-red-700/60 text-red-200 font-black flex items-center justify-center shrink-0">
                        {unit.bloodGroup}
                      </div>
                      <div>
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span>{unit.componentType.replace(/_/g, ' ')}</span>
                          <span className="font-mono text-[11px] text-slate-400">[{unit.unitBarcode}]</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {unit.bloodBankName} • {unit.storageLocation}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <div className="text-[11px] text-slate-300">Expires: {unit.expiryDate}</div>
                        <div className="text-[10px] text-emerald-400 font-medium flex items-center gap-1 justify-end">
                          <Check className="w-3 h-3" /> Screened Safe
                        </div>
                      </div>
                      <button
                        onClick={() => onOpenAuth('login')}
                        className="px-3.5 py-1.5 bg-red-700 hover:bg-red-600 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        Request Unit
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Academic Clinical Disclaimer Banner */}
          <div className="mt-4 p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed text-[11px]">
              <strong className="text-amber-400">Clinical Release Disclaimer:</strong> Blood availability shown here is
              for logistical coordination and academic demonstration. Actual release of blood components requires
              pre-transfusion major/minor cross-matching and verification by an authorized medical blood bank technologist.
            </p>
          </div>
        </div>
      </section>

      {/* 3. HOW LIFEFLOW WORKS */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-red-400 font-bold uppercase text-xs tracking-wider">Clinical Workflow Pipeline</span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-1">How LifeFlow Operates</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            An end-to-end medical logistics pipeline connecting voluntary donors, clinical labs, hospitals, and patients.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Voluntary Donation',
              desc: 'Donors schedule appointments, submit health declarations, and undergo vitals checks (Hb >= 12.5 g/dL).',
              icon: Heart,
            },
            {
              step: '02',
              title: 'Screening & Inward',
              desc: 'Lab technologists screen for 5 infectious markers and log barcode-traceable units with calculated shelf lives.',
              icon: ShieldCheck,
            },
            {
              step: '03',
              title: 'Requisition & Lock',
              desc: 'Hospitals request units by urgency. PostgreSQL pessimistic locks hold reserved stock securely.',
              icon: Lock,
            },
            {
              step: '04',
              title: 'Cross-Match & Issue',
              desc: 'Physician cross-matching is verified, units are formally marked ISSUED, and immutable transactions are logged.',
              icon: CheckCircle,
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative flex flex-col justify-between hover:border-slate-700 transition-all"
              >
                <div>
                  <div className="text-4xl font-black text-slate-800 mb-3">{item.step}</div>
                  <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-800/60 text-red-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-sm mb-2">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. DONOR REGISTRATION BENEFITS & INTERVALS */}
      <section className="py-16 bg-slate-900/60 border-y border-slate-800/80 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-red-400 font-bold uppercase text-xs tracking-wider">Donor Empowerment</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Give Blood. Save Lives. Track Your Impact.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Voluntary donors receive their personal donor dashboard with an automated 90-day recovery interval counter,
              verified digital certificate downloads, and emergency outreach alerts when their blood group is in critical demand.
            </p>

            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <Calendar className="w-5 h-5 text-red-400 shrink-0" />
                <div>
                  <span className="font-bold text-white block">Automated Medical Interval Tracker</span>
                  <span className="text-slate-400 text-[11px]">90-day safe window enforced between donations</span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <Award className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <span className="font-bold text-white block">Digital Appreciation Certificates</span>
                  <span className="text-slate-400 text-[11px]">Traceable certificate code with verification serial</span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <Activity className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <span className="font-bold text-white block">Vitals &amp; Hemoglobin History</span>
                  <span className="text-slate-400 text-[11px]">Audit records of BP, hemoglobin (g/dL), and screening logs</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onOpenAuth('register')}
                className="px-6 py-3 bg-red-700 hover:bg-red-600 text-white font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950"
              >
                <span>Register as a Donor</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Visual Compatibility Matrix */}
          <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Droplet className="w-4 h-4 text-red-500 fill-red-500" />
                <span>Interactive ABO/Rh Compatibility Matrix</span>
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Red Cell Compatibility</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((bg) => (
                <button
                  key={bg}
                  onClick={() => setSelectedCompatGroup(bg)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedCompatGroup === bg
                      ? 'bg-red-600 text-white shadow-md'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {bg} {bg === 'O-' ? '(Univ Donor)' : bg === 'AB+' ? '(Univ Recipient)' : ''}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider block mb-2">
                  Can Donate Red Cells To:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {compatibilityRules[selectedCompatGroup]?.canGiveTo.map((g) => (
                    <span key={g} className="px-2.5 py-1 rounded bg-red-950 border border-red-800 text-red-200 text-xs font-bold font-mono">
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block mb-2">
                  Can Receive Red Cells From:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {compatibilityRules[selectedCompatGroup]?.canReceiveFrom.map((g) => (
                    <span key={g} className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-800 text-emerald-200 text-xs font-bold font-mono">
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed pt-2">
              {selectedCompatGroup === 'O-'
                ? 'Type O Negative lacks A, B, and Rh antigens, making it the emergency red cell of choice in major trauma.'
                : `Surface antigens determine safe transfusion matching. Clinical lab cross-matching is always verified prior to release.`}
            </p>
          </div>
        </div>
      </section>

      {/* 5. PARTICIPATING ACCREDITED BLOOD BANKS */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-3">
          <div>
            <span className="text-red-400 font-bold uppercase text-xs tracking-wider">Facility Directory</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">Participating Transfusion Hubs</h2>
            <p className="text-xs text-slate-400 mt-1">
              Government-accredited regional transfusion centers connected to the LifeFlow portal.
            </p>
          </div>
          <button
            onClick={onGoToDashboard}
            className="text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer self-start md:self-auto"
          >
            <span>View All Facilities</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {bloodBanks.map((bank) => (
            <div
              key={bank.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-red-950/80 border border-red-800/60 text-red-400 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  {bank.isApproved ? (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                      Verified Hub
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                      Pending License
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-white text-sm mt-3.5 leading-snug">{bank.name}</h3>
                <div className="text-[11px] text-slate-400 mt-1 font-mono">Reg: {bank.registrationNumber}</div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                  <p>{bank.address}</p>
                  <p>
                    {bank.city}, {bank.state} {bank.pincode}
                  </p>
                  <p className="text-slate-400 font-medium">📞 {bank.phone}</p>
                  <p className="text-slate-400">⏰ {bank.operatingHours}</p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400 truncate max-w-[180px]">{bank.email}</span>
                <button
                  onClick={() => onOpenAuth('login')}
                  className="text-red-400 hover:text-red-300 font-semibold"
                >
                  Contact &rarr;
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. FREQUENTLY ASKED QUESTIONS */}
      <section className="py-16 bg-slate-900/60 px-4 sm:px-6 lg:px-8 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-red-400 font-bold uppercase text-xs tracking-wider">Knowledge Base</span>
            <h2 className="text-2xl font-extrabold text-white mt-1">Frequently Asked Questions</h2>
            <p className="text-xs text-slate-400 mt-1">Answers regarding medical eligibility, reservations, and security.</p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-xs">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-4 text-left flex items-center justify-between gap-4 font-semibold text-xs text-white hover:bg-slate-850 transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-slate-300 leading-relaxed border-t border-slate-800 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="bg-slate-950 text-slate-400 text-xs py-12 px-4 sm:px-6 lg:px-8 border-t border-slate-800/80 mt-auto">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-red-700 flex items-center justify-center text-white">
                <Droplet className="w-5 h-5 fill-white" />
              </div>
              <span className="text-white font-bold text-base">LifeFlow</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Enterprise Online Blood Bank Management System. Designed for final-year engineering evaluation featuring
              Spring Boot 3.x, PostgreSQL relational locking, and React 19.
            </p>
          </div>

          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-3">System Roles</h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>• System Administrator (RBAC &amp; Auditing)</li>
              <li>• Blood Bank Lab Technologist (Screening &amp; Issuance)</li>
              <li>• Hospital Emergency Liaison (Trauma Requisitions)</li>
              <li>• Voluntary Blood Donor (Interval Tracking)</li>
              <li>• Patient &amp; Family Requester</li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-3">Architecture &amp; Specs</h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>• Spring Data JPA with Pessimistic Locking</li>
              <li>• Flyway Schema Versioning &amp; Migrations</li>
              <li>• Stateless JWT HMAC-SHA256 Authentication</li>
              <li>• JUnit 5 &amp; Mockito Automated Tests</li>
              <li>
                <button onClick={onOpenDocs} className="text-red-400 hover:underline">
                  View ER Diagram &amp; Swagger Spec
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-3">Academic Notice</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              LifeFlow is developed as an academic capstone software demonstration. Blood products cannot be physically
              dispensed without certified serological laboratory clearance and physician prescription.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-8 pt-8 border-t border-slate-850 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <span>© {new Date().getFullYear()} LifeFlow • B.Tech CSE Final-Year Project</span>
          <span>PostgreSQL Relational ACID Compliance • Spring Boot 3.2.4</span>
        </div>
      </footer>
    </div>
  );
};
