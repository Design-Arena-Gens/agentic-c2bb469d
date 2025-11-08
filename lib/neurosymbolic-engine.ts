// Core Neuro-Symbolic Engine for Compositional Generalization

export interface Context {
  id: string;
  features: Record<string, any>;
  type: string;
}

export interface Behavior {
  id: string;
  action: string;
  repetition: number;
  positiveReinforcement: number;
  timestamp: number;
}

export interface Habit {
  contextId: string;
  behaviors: Behavior[];
  strength: number;
  compositionVector: number[];
}

export interface SymbolicRule {
  id: string;
  premise: string;
  conclusion: string;
  confidence: number;
}

export interface CompositionTransfer {
  sourceContext: string;
  targetContext: string;
  transferredBehaviors: string[];
  similarity: number;
}

// Neural component: Embedding and similarity computation
export class NeuralEncoder {
  private embeddingDim: number = 64;

  constructor(dim: number = 64) {
    this.embeddingDim = dim;
  }

  // Encode context features into embedding space
  encodeContext(context: Context): number[] {
    const features = Object.values(context.features);
    const embedding = new Array(this.embeddingDim).fill(0);

    // Simple hash-based encoding with feature importance
    features.forEach((feature, idx) => {
      const hash = this.hashFeature(String(feature));
      for (let i = 0; i < this.embeddingDim; i++) {
        embedding[i] += Math.sin(hash * (i + 1) * 0.1) * (1 / (idx + 1));
      }
    });

    return this.normalize(embedding);
  }

  // Encode behavior patterns
  encodeBehavior(behavior: Behavior): number[] {
    const embedding = new Array(this.embeddingDim).fill(0);
    const hash = this.hashFeature(behavior.action);

    for (let i = 0; i < this.embeddingDim; i++) {
      embedding[i] = Math.sin(hash * (i + 1) * 0.1) *
                     Math.log(behavior.repetition + 1) *
                     behavior.positiveReinforcement;
    }

    return this.normalize(embedding);
  }

  // Compute compositional embedding for habit
  composeHabitEmbedding(context: Context, behaviors: Behavior[]): number[] {
    const contextEmb = this.encodeContext(context);
    const behaviorEmbs = behaviors.map(b => this.encodeBehavior(b));

    // Compositional function: weighted sum with attention-like mechanism
    const composed = new Array(this.embeddingDim).fill(0);
    const totalWeight = behaviors.reduce((sum, b) =>
      sum + b.repetition * b.positiveReinforcement, 0);

    behaviors.forEach((behavior, idx) => {
      const weight = (behavior.repetition * behavior.positiveReinforcement) / (totalWeight + 1e-8);
      for (let i = 0; i < this.embeddingDim; i++) {
        composed[i] += (contextEmb[i] * 0.3 + behaviorEmbs[idx][i] * 0.7) * weight;
      }
    });

    return this.normalize(composed);
  }

  // Compute cosine similarity for compositional generalization
  cosineSimilarity(vec1: number[], vec2: number[]): number {
    let dot = 0, mag1 = 0, mag2 = 0;
    for (let i = 0; i < vec1.length; i++) {
      dot += vec1[i] * vec2[i];
      mag1 += vec1[i] * vec1[i];
      mag2 += vec2[i] * vec2[i];
    }
    return dot / (Math.sqrt(mag1) * Math.sqrt(mag2) + 1e-8);
  }

  private hashFeature(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private normalize(vec: number[]): number[] {
    const magnitude = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
    return vec.map(v => v / (magnitude + 1e-8));
  }
}

// Symbolic component: Rule extraction and reasoning
export class SymbolicReasoner {
  private rules: SymbolicRule[] = [];

  // Extract symbolic rules from habits
  extractRules(habits: Habit[], contexts: Map<string, Context>): SymbolicRule[] {
    const rules: SymbolicRule[] = [];

    // Rule extraction: IF context_features AND behavior_pattern THEN habit_formation
    habits.forEach(habit => {
      const context = contexts.get(habit.contextId);
      if (!context) return;

      const frequentBehaviors = habit.behaviors
        .filter(b => b.repetition > 2 && b.positiveReinforcement > 0.5)
        .sort((a, b) => b.repetition - a.repetition)
        .slice(0, 3);

      frequentBehaviors.forEach(behavior => {
        const rule: SymbolicRule = {
          id: `rule_${habit.contextId}_${behavior.id}`,
          premise: `context(${context.type}) AND repetition(${behavior.action}) > ${behavior.repetition}`,
          conclusion: `habit_formed(${behavior.action}, strength=${habit.strength})`,
          confidence: (behavior.repetition * behavior.positiveReinforcement) / 10
        };
        rules.push(rule);
      });
    });

    this.rules = rules;
    return rules;
  }

  // Compositional reasoning: transfer rules across contexts
  composeRules(sourceRules: SymbolicRule[], targetContext: Context): SymbolicRule[] {
    return sourceRules.map(rule => ({
      ...rule,
      id: `composed_${rule.id}_${targetContext.id}`,
      premise: rule.premise.replace(/context\([^)]+\)/, `context(${targetContext.type})`),
      confidence: rule.confidence * 0.8 // Reduced confidence for transferred rules
    }));
  }

  // Apply rules for inference
  applyRules(context: Context, behaviors: Behavior[]): { prediction: string; confidence: number }[] {
    const predictions: { prediction: string; confidence: number }[] = [];

    this.rules.forEach(rule => {
      if (rule.premise.includes(context.type)) {
        behaviors.forEach(behavior => {
          if (rule.premise.includes(behavior.action)) {
            predictions.push({
              prediction: rule.conclusion,
              confidence: rule.confidence
            });
          }
        });
      }
    });

    return predictions.sort((a, b) => b.confidence - a.confidence);
  }
}

// Integrated Neuro-Symbolic CARS Engine
export class NeuroSymbolicCARS {
  private neuralEncoder: NeuralEncoder;
  private symbolicReasoner: SymbolicReasoner;
  private habits: Map<string, Habit>;
  private contexts: Map<string, Context>;

  constructor() {
    this.neuralEncoder = new NeuralEncoder(64);
    this.symbolicReasoner = new SymbolicReasoner();
    this.habits = new Map();
    this.contexts = new Map();
  }

  // Core: Habit formation according to Habits = Context[Behaviors(Repetition + Positive Reinforcement)]
  formHabit(context: Context, behaviors: Behavior[]): Habit {
    // Calculate habit strength based on the equation
    const habitStrength = behaviors.reduce((strength, behavior) => {
      return strength + (behavior.repetition * behavior.positiveReinforcement);
    }, 0) / behaviors.length;

    // Create compositional embedding
    const compositionVector = this.neuralEncoder.composeHabitEmbedding(context, behaviors);

    const habit: Habit = {
      contextId: context.id,
      behaviors,
      strength: habitStrength,
      compositionVector
    };

    this.habits.set(context.id, habit);
    this.contexts.set(context.id, context);

    return habit;
  }

  // Compositional Generalization: Transfer habits to new contexts
  transferHabits(sourceContextId: string, targetContext: Context): CompositionTransfer {
    const sourceHabit = this.habits.get(sourceContextId);
    if (!sourceHabit) {
      throw new Error('Source habit not found');
    }

    const sourceContext = this.contexts.get(sourceContextId)!;

    // Neural: Compute context similarity
    const sourceEmb = this.neuralEncoder.encodeContext(sourceContext);
    const targetEmb = this.neuralEncoder.encodeContext(targetContext);
    const similarity = this.neuralEncoder.cosineSimilarity(sourceEmb, targetEmb);

    // Symbolic: Extract and compose rules
    const sourceRules = this.symbolicReasoner.extractRules([sourceHabit], this.contexts);
    const transferredRules = this.symbolicReasoner.composeRules(sourceRules, targetContext);

    // Transfer behaviors with similarity-weighted strength
    const transferredBehaviors = sourceHabit.behaviors.map(b => ({
      ...b,
      positiveReinforcement: b.positiveReinforcement * similarity
    }));

    // Form new habit in target context
    const transferredHabit = this.formHabit(targetContext, transferredBehaviors);

    return {
      sourceContext: sourceContextId,
      targetContext: targetContext.id,
      transferredBehaviors: transferredBehaviors.map(b => b.action),
      similarity
    };
  }

  // Recommend items based on compositional understanding
  recommend(context: Context, candidateItems: string[]): Array<{ item: string; score: number; reasoning: string }> {
    const contextEmb = this.neuralEncoder.encodeContext(context);
    const recommendations: Array<{ item: string; score: number; reasoning: string }> = [];

    // Find similar contexts and their habits
    const similarHabits: Array<{ habit: Habit; similarity: number }> = [];
    this.habits.forEach((habit, contextId) => {
      const habitContext = this.contexts.get(contextId)!;
      const habitEmb = this.neuralEncoder.encodeContext(habitContext);
      const similarity = this.neuralEncoder.cosineSimilarity(contextEmb, habitEmb);
      if (similarity > 0.3) {
        similarHabits.push({ habit, similarity });
      }
    });

    // Score candidates based on compositional generalization
    candidateItems.forEach(item => {
      let score = 0;
      let reasoning = '';

      similarHabits.forEach(({ habit, similarity }) => {
        const relevantBehaviors = habit.behaviors.filter(b =>
          b.action.toLowerCase().includes(item.toLowerCase()) ||
          item.toLowerCase().includes(b.action.toLowerCase())
        );

        if (relevantBehaviors.length > 0) {
          const behaviorScore = relevantBehaviors.reduce((sum, b) =>
            sum + b.repetition * b.positiveReinforcement, 0) / relevantBehaviors.length;
          score += behaviorScore * similarity * habit.strength;
          reasoning = `Transfer from context ${habit.contextId} (similarity: ${similarity.toFixed(2)})`;
        }
      });

      if (score > 0) {
        recommendations.push({ item, score, reasoning });
      }
    });

    return recommendations.sort((a, b) => b.score - a.score);
  }

  // Get all habits for analysis
  getAllHabits(): Array<{ contextId: string; habit: Habit; context: Context }> {
    return Array.from(this.habits.entries()).map(([contextId, habit]) => ({
      contextId,
      habit,
      context: this.contexts.get(contextId)!
    }));
  }

  // Analyze compositional generalization capability
  analyzeGeneralization(): {
    totalContexts: number;
    totalHabits: number;
    avgHabitStrength: number;
    compositionCapability: number;
  } {
    const habits = Array.from(this.habits.values());
    const avgStrength = habits.reduce((sum, h) => sum + h.strength, 0) / (habits.length || 1);

    // Measure composition capability by context diversity
    const contextTypes = new Set(Array.from(this.contexts.values()).map(c => c.type));
    const compositionCapability = contextTypes.size / (this.contexts.size || 1);

    return {
      totalContexts: this.contexts.size,
      totalHabits: this.habits.size,
      avgHabitStrength: avgStrength,
      compositionCapability
    };
  }
}
