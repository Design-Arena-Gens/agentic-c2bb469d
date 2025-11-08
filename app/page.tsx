'use client';

import { useState, useEffect } from 'react';
import { NeuroSymbolicCARS, Context, Behavior, Habit } from '@/lib/neurosymbolic-engine';
import {
  generateSampleData,
  processLDOSCoMoDaDataset,
  LDOSCoMoDaEntry,
  evaluateComposition
} from '@/lib/ldos-comoda-adapter';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ScatterChart, Scatter, ZAxis } from 'recharts';
import { Brain, Zap, TrendingUp, BookOpen, Play, RefreshCw } from 'lucide-react';

export default function Home() {
  const [engine, setEngine] = useState<NeuroSymbolicCARS | null>(null);
  const [dataset, setDataset] = useState<LDOSCoMoDaEntry[]>([]);
  const [habits, setHabits] = useState<Array<{ contextId: string; habit: Habit; context: Context }>>([]);
  const [recommendations, setRecommendations] = useState<Array<{ item: string; score: number; reasoning: string }>>([]);
  const [selectedUserId, setSelectedUserId] = useState<number>(1);
  const [targetContext, setTargetContext] = useState<Context | null>(null);
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [compositionTransfer, setCompositionTransfer] = useState<any>(null);
  const [step, setStep] = useState<'init' | 'trained' | 'transfer' | 'recommend'>('init');

  // Initialize engine and load data
  const initializeSystem = () => {
    const newEngine = new NeuroSymbolicCARS();
    const sampleData = generateSampleData(5, 30);

    setEngine(newEngine);
    setDataset(sampleData);
    setStep('init');
    setHabits([]);
    setRecommendations([]);
    setAnalysisResults(null);
    setCompositionTransfer(null);
  };

  useEffect(() => {
    initializeSystem();
  }, []);

  // Train the system with LDOS-CoMoDa data
  const trainSystem = () => {
    if (!engine) return;

    const { userHabits } = processLDOSCoMoDaDataset(dataset);

    // Form habits for selected user
    const userHabitsData = userHabits.get(selectedUserId) || [];
    userHabitsData.forEach(({ context, behaviors }) => {
      if (behaviors.length > 0) {
        engine.formHabit(context, behaviors);
      }
    });

    const allHabits = engine.getAllHabits();
    setHabits(allHabits);

    // Analyze generalization
    const analysis = engine.analyzeGeneralization();
    setAnalysisResults(analysis);

    setStep('trained');
  };

  // Demonstrate compositional transfer
  const demonstrateTransfer = () => {
    if (!engine || habits.length < 2) return;

    // Select source and target contexts
    const sourceHabit = habits[0];
    const newTargetContext: Context = {
      id: 'new_context_transfer',
      type: 'weekend_evening',
      features: {
        time: 'evening',
        daytype: 'weekend',
        season: 'summer',
        location: 'home',
        weather: 'sunny',
        social: 'family',
        mood: 'positive',
        physical: 'healthy',
        dominantEmo: 'happy'
      }
    };

    setTargetContext(newTargetContext);

    // Transfer habits
    const transfer = engine.transferHabits(sourceHabit.contextId, newTargetContext);
    setCompositionTransfer(transfer);

    // Update habits
    const updatedHabits = engine.getAllHabits();
    setHabits(updatedHabits);

    setStep('transfer');
  };

  // Generate recommendations
  const generateRecommendations = () => {
    if (!engine || !targetContext) return;

    const candidateItems = Array.from({ length: 20 }, (_, i) => `item_${i + 1}`);
    const recs = engine.recommend(targetContext, candidateItems);

    setRecommendations(recs.slice(0, 10));
    setStep('recommend');
  };

  // Visualization data
  const getHabitStrengthData = () => {
    return habits.map((h, idx) => ({
      name: `C${idx + 1}`,
      strength: h.habit.strength.toFixed(2),
      behaviors: h.habit.behaviors.length
    }));
  };

  const getCompositionVectorData = () => {
    if (habits.length === 0) return [];
    return habits[0].habit.compositionVector.slice(0, 8).map((val, idx) => ({
      dimension: `D${idx + 1}`,
      value: val.toFixed(3)
    }));
  };

  const getBehaviorDistribution = () => {
    const distribution: Record<string, number> = {};
    habits.forEach(h => {
      h.habit.behaviors.forEach(b => {
        const repetitionBucket = Math.floor(b.repetition);
        distribution[repetitionBucket] = (distribution[repetitionBucket] || 0) + 1;
      });
    });

    return Object.entries(distribution).map(([rep, count]) => ({
      repetition: `${rep}x`,
      count
    }));
  };

  const getContextFeatureRadar = () => {
    if (!targetContext) return [];

    const features = targetContext.features;
    return Object.entries(features).slice(0, 6).map(([key, value]) => ({
      feature: key,
      value: typeof value === 'string' ? value.length / 10 : value
    }));
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Brain className="w-12 h-12 text-purple-400" />
            <h1 className="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
              Neuro-Symbolic CARS
            </h1>
          </div>
          <p className="text-xl text-gray-300 mb-2">
            Compositional Generalization for Contextual Recommender Systems
          </p>
          <p className="text-sm text-gray-400">
            Habits = Context [Behaviors (Repetition + Positive Reinforcement)]
          </p>
        </div>

        {/* Control Panel */}
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 mb-8 border border-purple-500/20">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-400" />
            Control Panel
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={initializeSystem}
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-5 h-5" />
              Reset System
            </button>
            <button
              onClick={trainSystem}
              disabled={!engine || step !== 'init'}
              className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 px-6 py-3 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" />
              1. Train Habits
            </button>
            <button
              onClick={demonstrateTransfer}
              disabled={step !== 'trained'}
              className="bg-gradient-to-r from-pink-600 to-pink-700 hover:from-pink-500 hover:to-pink-600 px-6 py-3 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <TrendingUp className="w-5 h-5" />
              2. Transfer Knowledge
            </button>
            <button
              onClick={generateRecommendations}
              disabled={step !== 'transfer'}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 px-6 py-3 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <BookOpen className="w-5 h-5" />
              3. Recommend
            </button>
          </div>
          <div className="mt-4 text-center text-sm text-gray-400">
            Status: <span className="text-purple-400 font-semibold">{step.toUpperCase()}</span> |
            Dataset: {dataset.length} entries |
            Habits: {habits.length} contexts
          </div>
        </div>

        {/* Analysis Results */}
        {analysisResults && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-purple-600/20 to-purple-900/20 backdrop-blur rounded-xl p-6 border border-purple-500/30">
              <div className="text-3xl font-bold text-purple-400">{analysisResults.totalContexts}</div>
              <div className="text-gray-300 mt-1">Total Contexts</div>
            </div>
            <div className="bg-gradient-to-br from-pink-600/20 to-pink-900/20 backdrop-blur rounded-xl p-6 border border-pink-500/30">
              <div className="text-3xl font-bold text-pink-400">{analysisResults.totalHabits}</div>
              <div className="text-gray-300 mt-1">Formed Habits</div>
            </div>
            <div className="bg-gradient-to-br from-blue-600/20 to-blue-900/20 backdrop-blur rounded-xl p-6 border border-blue-500/30">
              <div className="text-3xl font-bold text-blue-400">{analysisResults.avgHabitStrength.toFixed(2)}</div>
              <div className="text-gray-300 mt-1">Avg Habit Strength</div>
            </div>
            <div className="bg-gradient-to-br from-green-600/20 to-green-900/20 backdrop-blur rounded-xl p-6 border border-green-500/30">
              <div className="text-3xl font-bold text-green-400">{(analysisResults.compositionCapability * 100).toFixed(1)}%</div>
              <div className="text-gray-300 mt-1">Composition Capability</div>
            </div>
          </div>
        )}

        {/* Visualizations */}
        {habits.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Habit Strength Chart */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-purple-500/20">
              <h3 className="text-xl font-bold mb-4 text-purple-400">Habit Strength by Context</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getHabitStrengthData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="name" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #6B21A8' }} />
                  <Legend />
                  <Bar dataKey="strength" fill="#A855F7" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Composition Vector */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-purple-500/20">
              <h3 className="text-xl font-bold mb-4 text-pink-400">Compositional Embedding (First 8D)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={getCompositionVectorData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="dimension" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #DB2777' }} />
                  <Legend />
                  <Line type="monotone" dataKey="value" stroke="#EC4899" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Behavior Distribution */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-purple-500/20">
              <h3 className="text-xl font-bold mb-4 text-blue-400">Behavior Repetition Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getBehaviorDistribution()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="repetition" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #2563EB' }} />
                  <Legend />
                  <Bar dataKey="count" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Context Features Radar */}
            {targetContext && (
              <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-purple-500/20">
                <h3 className="text-xl font-bold mb-4 text-green-400">Target Context Features</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={getContextFeatureRadar()}>
                    <PolarGrid stroke="#374151" />
                    <PolarAngleAxis dataKey="feature" stroke="#9CA3AF" />
                    <PolarRadiusAxis stroke="#9CA3AF" />
                    <Radar name="Features" dataKey="value" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #10B981' }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {/* Composition Transfer Results */}
        {compositionTransfer && (
          <div className="bg-gradient-to-r from-purple-900/30 to-pink-900/30 backdrop-blur rounded-2xl p-6 mb-8 border border-purple-500/30">
            <h3 className="text-2xl font-bold mb-4 text-purple-300">Compositional Transfer Results</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-gray-300 mb-2"><span className="font-semibold text-purple-400">Source Context:</span> {compositionTransfer.sourceContext}</p>
                <p className="text-gray-300 mb-2"><span className="font-semibold text-pink-400">Target Context:</span> {compositionTransfer.targetContext}</p>
                <p className="text-gray-300 mb-2"><span className="font-semibold text-blue-400">Similarity Score:</span> {(compositionTransfer.similarity * 100).toFixed(1)}%</p>
              </div>
              <div>
                <p className="font-semibold text-green-400 mb-2">Transferred Behaviors:</p>
                <div className="flex flex-wrap gap-2">
                  {compositionTransfer.transferredBehaviors.slice(0, 8).map((behavior: string, idx: number) => (
                    <span key={idx} className="bg-green-600/20 px-3 py-1 rounded-full text-sm border border-green-500/30">
                      {behavior}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-purple-500/20">
            <h3 className="text-2xl font-bold mb-4 text-green-400">Top Recommendations</h3>
            <div className="space-y-3">
              {recommendations.map((rec, idx) => (
                <div key={idx} className="bg-gradient-to-r from-green-900/20 to-blue-900/20 p-4 rounded-lg border border-green-500/20 hover:border-green-500/40 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-2xl font-bold text-green-400">#{idx + 1}</div>
                      <div>
                        <div className="font-semibold text-white">{rec.item}</div>
                        <div className="text-sm text-gray-400">{rec.reasoning}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-400">{rec.score.toFixed(2)}</div>
                      <div className="text-xs text-gray-400">Score</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Methodology */}
        <div className="mt-12 bg-slate-800/30 backdrop-blur rounded-2xl p-8 border border-purple-500/20">
          <h2 className="text-3xl font-bold mb-6 text-center bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
            Implementation Approach
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-purple-600/10 to-purple-900/10 p-6 rounded-xl border border-purple-500/30">
              <h3 className="text-xl font-bold mb-3 text-purple-400">1. Neural Component</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>• Context & behavior embeddings (64D)</li>
                <li>• Compositional function for habits</li>
                <li>• Cosine similarity for transfer</li>
                <li>• Attention-weighted composition</li>
              </ul>
            </div>
            <div className="bg-gradient-to-br from-pink-600/10 to-pink-900/10 p-6 rounded-xl border border-pink-500/30">
              <h3 className="text-xl font-bold mb-3 text-pink-400">2. Symbolic Component</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>• Rule extraction from habits</li>
                <li>• IF-THEN compositional reasoning</li>
                <li>• Rule transfer across contexts</li>
                <li>• Confidence-based inference</li>
              </ul>
            </div>
            <div className="bg-gradient-to-br from-green-600/10 to-green-900/10 p-6 rounded-xl border border-green-500/30">
              <h3 className="text-xl font-bold mb-3 text-green-400">3. Habit Modeling</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>• Habit = Context[Behaviors(...)]</li>
                <li>• Repetition × Reinforcement</li>
                <li>• Compositional generalization</li>
                <li>• LDOS-CoMoDa integration</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 bg-gradient-to-r from-blue-900/20 to-purple-900/20 p-6 rounded-xl border border-blue-500/30">
            <h3 className="text-xl font-bold mb-3 text-blue-400">Key Innovation: Compositional Generalization</h3>
            <p className="text-gray-300 text-sm leading-relaxed">
              The system combines neural embeddings for pattern recognition with symbolic rules for interpretable reasoning.
              By modeling habits as compositions of contexts and behaviors (with repetition and reinforcement), it enables
              transfer learning across contexts—a core human cognitive ability. The LDOS-CoMoDa dataset provides rich contextual
              features (time, location, social, mood) that allow the system to discover compositional structures and generalize
              behavioral patterns from familiar to novel contexts with high similarity.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
