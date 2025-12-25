
import React, { useState, useEffect, useMemo } from 'react';
import { 
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis, 
  Cell
} from 'recharts';
import { 
  Users, BookOpen, GraduationCap, Percent, LayoutDashboard, Database, BrainCircuit, Search, Info, TrendingUp, Cpu, UserPlus, ArrowRight, Save, PlusCircle
} from 'lucide-react';
import { CSV_DATA } from './constants';
import { StudentRecord, DatasetStats } from './types';
import { StatsCard } from './components/StatsCard';
import { geminiService } from './services/geminiService';

// Extend the record type to track newly added entries in the UI
interface ExtendedRecord extends StudentRecord {
  isNew?: boolean;
}

const App: React.FC = () => {
  const [data, setData] = useState<ExtendedRecord[]>([]);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // KNN Sandbox State
  const [knnInput, setKnnInput] = useState({ age: 22, study_hours: 12, avg_grade: 75 });
  const [neighbors, setNeighbors] = useState<(ExtendedRecord & { distance: number })[]>([]);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  useEffect(() => {
    const lines = CSV_DATA.trim().split('\n');
    const records = lines.slice(1).map(line => {
      const [age, study_hours, avg_grade, passed] = line.split(',').map(Number);
      return { age, study_hours, avg_grade, passed };
    });
    setData(records);
  }, []);

  const stats: DatasetStats = useMemo(() => {
    if (data.length === 0) return { totalCount: 0, avgAge: 0, avgStudyHours: 0, avgGrade: 0, passRate: 0 };
    
    const totals = data.reduce((acc, curr) => ({
      age: acc.age + curr.age,
      study: acc.study + curr.study_hours,
      grade: acc.grade + curr.avg_grade,
      passed: acc.passed + curr.passed
    }), { age: 0, study: 0, grade: 0, passed: 0 });

    return {
      totalCount: data.length,
      avgAge: Math.round(totals.age / data.length),
      avgStudyHours: parseFloat((totals.study / data.length).toFixed(1)),
      avgGrade: Math.round(totals.grade / data.length),
      passRate: Math.round((totals.passed / data.length) * 100)
    };
  }, [data]);

  // KNN Calculation Logic
  useEffect(() => {
    if (data.length === 0) return;

    const ranges = { age: [18, 30], study: [0, 20], grade: [40, 100] };
    const normalize = (val: number, range: number[]) => (val - range[0]) / (range[1] - range[0]);

    const scoredData = data.map(record => {
      const dAge = normalize(record.age, ranges.age) - normalize(knnInput.age, ranges.age);
      const dStudy = normalize(record.study_hours, ranges.study) - normalize(knnInput.study_hours, ranges.study);
      const dGrade = normalize(record.avg_grade, ranges.grade) - normalize(knnInput.avg_grade, ranges.grade);
      
      const distance = Math.sqrt(dAge*dAge + dStudy*dStudy + dGrade*dGrade);
      return { ...record, distance };
    });

    const sorted = scoredData.sort((a, b) => a.distance - b.distance).slice(0, 5);
    setNeighbors(sorted);
  }, [knnInput, data]);

  const knnPrediction = useMemo(() => {
    const passedCount = neighbors.filter(n => n.passed === 1).length;
    return passedCount >= 3 ? 1 : 0;
  }, [neighbors]);

  const handleAddStudent = () => {
    const newStudent: ExtendedRecord = {
      ...knnInput,
      passed: knnPrediction,
      isNew: true
    };
    
    // Prepend to data so it shows up first in the list
    setData(prev => [newStudent, ...prev]);
    setCurrentPage(1);
    
    // Visual feedback
    setShowSaveSuccess(true);
    setTimeout(() => setShowSaveSuccess(false), 3000);
  };

  const filteredData = useMemo(() => {
    return data.filter(record => 
      record.age.toString().includes(searchTerm) ||
      record.avg_grade.toString().includes(searchTerm)
    );
  }, [data, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(start, start + rowsPerPage);
  }, [filteredData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / rowsPerPage);

  const handleAnalyze = async () => {
    setLoadingAnalysis(true);
    try {
      const result = await geminiService.analyzeDataset(CSV_DATA);
      setAnalysis(result);
    } catch (err) {
      alert("Error analyzing data. Please try again.");
    } finally {
      setLoadingAnalysis(false);
    }
  };

  return (
    <div className="min-h-screen pb-12 bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Success Analyzer</h1>
          </div>
          <button 
            onClick={handleAnalyze}
            disabled={loadingAnalysis}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2 rounded-xl transition-all font-semibold text-sm shadow-sm"
          >
            {loadingAnalysis ? <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> : <BrainCircuit className="w-4 h-4" />}
            AI Explanation
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Predictive Hero & Add Student Section */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 lg:p-12 text-white shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 border border-blue-500/30 rounded-full text-blue-300 text-xs font-bold uppercase tracking-widest">
              <Cpu className="w-3 h-3" /> Machine Learning Sandbox
            </div>
            <h2 className="text-4xl lg:text-5xl font-black leading-tight">Add Student <span className="text-blue-400">& Predict</span></h2>
            <p className="text-slate-400 text-lg">
              Configure student parameters below. The KNN model will instantly predict their outcome. Click "Save to Dataset" to add them to our database.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-4">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Age</label>
                  <span className="text-blue-400 font-black">{knnInput.age}</span>
                </div>
                <input type="range" min="18" max="30" value={knnInput.age} onChange={e => setKnnInput({...knnInput, age: Number(e.target.value)})} className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500" />
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Study Hours</label>
                  <span className="text-blue-400 font-black">{knnInput.study_hours}h</span>
                </div>
                <input type="range" min="0" max="20" value={knnInput.study_hours} onChange={e => setKnnInput({...knnInput, study_hours: Number(e.target.value)})} className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500" />
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Avg Grade</label>
                  <span className="text-blue-400 font-black">{knnInput.avg_grade}%</span>
                </div>
                <input type="range" min="40" max="100" value={knnInput.avg_grade} onChange={e => setKnnInput({...knnInput, avg_grade: Number(e.target.value)})} className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500" />
              </div>
            </div>
          </div>

          <div className="w-full lg:w-[420px] bg-white/5 backdrop-blur-2xl rounded-[2rem] p-10 border border-white/10 flex flex-col items-center text-center relative z-10 transition-all duration-500 hover:border-white/20">
            <div className={`w-24 h-24 rounded-3xl flex items-center justify-center mb-8 shadow-2xl rotate-3 transition-transform duration-500 hover:rotate-0 ${knnPrediction ? 'bg-emerald-500 text-white shadow-emerald-500/30' : 'bg-rose-500 text-white shadow-rose-500/30'}`}>
              <GraduationCap className="w-12 h-12" />
            </div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">KNN Verdict</div>
            <div className={`text-5xl font-black mb-6 tracking-tighter ${knnPrediction ? 'text-emerald-400' : 'text-rose-400'}`}>
              {knnPrediction ? 'PASS' : 'FAIL'}
            </div>
            
            <button 
              onClick={handleAddStudent}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all active:scale-95 shadow-lg shadow-blue-600/20"
            >
              <Save className="w-5 h-5" />
              Save Student to Dataset
            </button>

            {showSaveSuccess && (
              <div className="absolute inset-0 bg-emerald-500 rounded-[2rem] flex flex-col items-center justify-center text-white animate-in zoom-in duration-300">
                <PlusCircle className="w-16 h-16 mb-4 animate-bounce" />
                <div className="text-xl font-black">Record Added!</div>
                <div className="text-sm opacity-80 mt-2">Updating model state...</div>
              </div>
            )}

            <div className="w-full h-px bg-white/10 my-8" />
            <div className="text-[11px] text-slate-400 leading-relaxed max-w-[280px]">
              Prediction generated from <strong>5 nearest neighbors</strong>. This student is currently unique from the training set.
            </div>
          </div>
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-blue-600/10 blur-[150px] rounded-full translate-x-1/3 translate-y-1/3" />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard label="Dataset Size" value={stats.totalCount} icon={<Users className="w-6 h-6" />} />
          <StatsCard label="Avg Performance" value={`${stats.avgGrade}%`} icon={<GraduationCap className="w-6 h-6" />} />
          <StatsCard label="Success Rate" value={`${stats.passRate}%`} icon={<Percent className="w-6 h-6" />} />
          <StatsCard label="Avg Effort" value={stats.avgStudyHours} icon={<BookOpen className="w-6 h-6" />} />
        </div>

        {analysis && (
          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="bg-slate-900 px-8 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BrainCircuit className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-white text-lg">AI Deep Analysis</h3>
              </div>
              <button onClick={() => setAnalysis(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="p-8 lg:p-12 prose prose-slate max-w-none text-slate-700 leading-relaxed text-lg">
              <div className="whitespace-pre-wrap">{analysis}</div>
            </div>
          </div>
        )}

        {/* KNN Mechanics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg"><UserPlus className="w-5 h-5 text-blue-600" /></div>
              K-Nearest Neighbors
            </h3>
            <div className="space-y-4">
              {neighbors.map((n, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-blue-200 transition-all">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${n.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {n.passed ? 'P' : 'F'}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Actual Record #{i+1}</div>
                      <div className="text-xs text-slate-500">{n.study_hours}h study • {n.avg_grade}% grade</div>
                    </div>
                  </div>
                  <div className="text-[10px] font-black text-slate-300 group-hover:text-blue-400 transition-colors uppercase tracking-widest">
                    {n.distance.toFixed(3)}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 p-5 bg-indigo-50 rounded-2xl text-[11px] text-indigo-700 font-semibold leading-relaxed">
              <Info className="w-4 h-4 inline mr-2 mb-0.5" />
              These 5 records are the closest points to your current sandbox configuration. The "K" in KNN represents this group size.
            </div>
          </div>

          <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-8 flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg"><Database className="w-5 h-5 text-blue-600" /></div>
              Spatial Analysis
            </h3>
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" dataKey="study_hours" name="Hours" unit="h" domain={[0, 20]} />
                  <YAxis type="number" dataKey="avg_grade" name="Grade" unit="%" domain={[40, 100]} />
                  <ZAxis type="number" range={[100, 100]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Other Students" data={data} fill="#e2e8f0" fillOpacity={0.4} />
                  <Scatter name="Closest Neighbors" data={neighbors} fill="#3b82f6" fillOpacity={1}>
                    {neighbors.map((entry, index) => (
                      <Cell key={`neighbor-${index}`} fill={entry.passed ? '#10b981' : '#ef4444'} stroke="#fff" strokeWidth={2} />
                    ))}
                  </Scatter>
                  <Scatter name="Your Input" data={[knnInput]} fill="#3b82f6">
                    <Cell fill="#000" stroke="#fff" strokeWidth={3} className="animate-pulse" />
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-8 flex gap-8 text-[10px] font-black uppercase tracking-widest justify-center border-t border-slate-50 pt-6">
              <div className="flex items-center gap-2.5 text-slate-900"><div className="w-3 h-3 rounded-full bg-black" /> Current Config</div>
              <div className="flex items-center gap-2.5 text-emerald-600"><div className="w-3 h-3 rounded-full bg-[#10b981]" /> Pass Neighbor</div>
              <div className="flex items-center gap-2.5 text-rose-600"><div className="w-3 h-3 rounded-full bg-[#ef4444]" /> Fail Neighbor</div>
            </div>
          </div>
        </div>

        {/* Table Explorer */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Global Record Explorer</h3>
              <p className="text-slate-500 font-medium text-sm">Reviewing {filteredData.length} total entries</p>
            </div>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search database..." 
                className="pl-11 pr-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-full sm:w-80 transition-all"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Age</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Effort (Hrs)</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Grade</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedData.map((record, i) => (
                  <tr key={i} className={`hover:bg-slate-50/80 transition-colors group ${record.isNew ? 'bg-blue-50/40 animate-in slide-in-from-top-2 duration-500' : ''}`}>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-700">{record.age}</span>
                        {record.isNew && (
                          <span className="text-[9px] font-black text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded uppercase tracking-tighter">New</span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-5 text-slate-600 font-medium">{record.study_hours}h</td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <span className="font-black text-slate-900 w-10">{record.avg_grade}%</span>
                        <div className="flex-1 h-1 bg-slate-100 rounded-full max-w-[60px] hidden sm:block">
                          <div className="h-full bg-blue-500 rounded-full transition-all duration-1000" style={{ width: `${record.avg_grade}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <span className={`inline-flex px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter ${
                        record.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {record.passed ? 'Success' : 'Fail'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-8 py-6 bg-slate-50/50 flex items-center justify-between border-t border-slate-100">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Page {currentPage} of {totalPages}</div>
            <div className="flex gap-2">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-30 transition-all shadow-sm">
                <ArrowRight className="w-4 h-4 rotate-180" />
              </button>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-30 transition-all shadow-sm">
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 text-center mt-12 mb-12">
        <div className="inline-flex items-center gap-3 text-slate-400 bg-white px-8 py-4 rounded-3xl border border-slate-200 shadow-sm">
          <TrendingUp className="w-4 h-4 text-blue-500" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em]">Live Learning Interface • v1.3</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
